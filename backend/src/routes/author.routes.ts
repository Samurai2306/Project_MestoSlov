import { Router } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.middleware';
import { UserRole } from '../models/User';
import { catchAsync } from '../middleware/error.middleware';
import { Response } from 'express';
import { AppDataSource } from '../config/database.config';
import { Route, RouteStatus } from '../models/Route';
import { RoutePoint } from '../models/RoutePoint';
import { Purchase, PurchaseStatus } from '../models/Purchase';
import { Payout } from '../models/Payout';

const router = Router();
const routeRepository = AppDataSource.getRepository(Route);
const routePointRepository = AppDataSource.getRepository(RoutePoint);
const purchaseRepository = AppDataSource.getRepository(Purchase);
const payoutRepository = AppDataSource.getRepository(Payout);

// Все маршруты требуют аутентификации и роль автора
router.use(authenticate, authorize(UserRole.AUTHOR, UserRole.ADMIN));

// Получить дашборд автора
router.get('/dashboard', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  // Статистика маршрутов
  const routes = await routeRepository.find({
    where: { authorId: req.user.id },
  });

  const totalRoutes = routes.length;
  const publishedRoutes = routes.filter((r) => r.status === RouteStatus.PUBLISHED).length;
  const pendingRoutes = routes.filter((r) => r.status === RouteStatus.PENDING).length;

  // Статистика продаж
  const purchases = await purchaseRepository
    .createQueryBuilder('purchase')
    .innerJoin('purchase.route', 'route')
    .where('route.authorId = :authorId', { authorId: req.user.id })
    .andWhere('purchase.status = :status', { status: PurchaseStatus.COMPLETED })
    .getMany();

  const totalSales = purchases.length;
  const totalRevenue = purchases.reduce((sum, p) => sum + Number(p.amount), 0);
  const authorEarnings = totalRevenue * 0.7;

  // Средний рейтинг
  const averageRating =
    routes.reduce((sum, r) => sum + Number(r.rating), 0) / (routes.length || 1);

  // Недавние продажи
  const recentSales = await purchaseRepository
    .createQueryBuilder('purchase')
    .innerJoin('purchase.route', 'route')
    .where('route.authorId = :authorId', { authorId: req.user.id })
    .andWhere('purchase.status = :status', { status: PurchaseStatus.COMPLETED })
    .orderBy('purchase.completedAt', 'DESC')
    .limit(10)
    .select([
      'purchase.id',
      'purchase.amount',
      'purchase.completedAt',
      'route.title',
    ])
    .getMany();

  // Топ маршруты
  const topRoutes = routes
    .sort((a, b) => b.purchasesCount - a.purchasesCount)
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      title: r.title,
      sales: r.purchasesCount,
      revenue: r.purchasesCount * Number(r.price),
      rating: r.rating,
    }));

  res.status(200).json({
    overview: {
      totalRoutes,
      publishedRoutes,
      pendingRoutes,
      totalSales,
      totalRevenue: totalRevenue.toFixed(2),
      authorEarnings: authorEarnings.toFixed(2),
      averageRating: averageRating.toFixed(2),
    },
    recentSales: recentSales.map((p: any) => ({
      routeTitle: p.route?.title || 'Unknown',
      amount: p.amount,
      authorAmount: (Number(p.amount) * 0.7).toFixed(2),
      purchasedAt: p.completedAt,
    })),
    topRoutes,
  });
}));

// Получить список своих маршрутов
router.get('/routes', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const routes = await routeRepository.find({
    where: { authorId: req.user.id },
    order: { createdAt: 'DESC' },
  });

  res.status(200).json({ data: routes });
}));

// Создать новый маршрут
router.post('/routes', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const route = routeRepository.create({
    ...req.body,
    authorId: req.user.id,
    status: RouteStatus.DRAFT,
  });

  await routeRepository.save(route);

  res.status(201).json(route);
}));

// Обновить маршрут
router.put('/routes/:id', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const route = await routeRepository.findOne({
    where: { id: req.params.id, authorId: req.user.id },
  });

  if (!route) {
    return res.status(404).json({ message: 'Route not found' });
  }

  Object.assign(route, req.body);
  await routeRepository.save(route);

  res.status(200).json(route);
}));

// Добавить точку к маршруту
router.post('/routes/:id/points', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const route = await routeRepository.findOne({
    where: { id: req.params.id, authorId: req.user.id },
  });

  if (!route) {
    return res.status(404).json({ message: 'Route not found' });
  }

  const point = routePointRepository.create({
    ...req.body,
    routeId: route.id,
  });

  await routePointRepository.save(point);

  // Обновляем счетчик точек
  await routeRepository.increment({ id: route.id }, 'pointsCount', 1);

  res.status(201).json(point);
}));

// Отправить маршрут на модерацию
router.post('/routes/:id/submit', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const route = await routeRepository.findOne({
    where: { id: req.params.id, authorId: req.user.id },
  });

  if (!route) {
    return res.status(404).json({ message: 'Route not found' });
  }

  // Проверяем готовность маршрута
  if (route.pointsCount < 1) {
    return res.status(400).json({ message: 'Route must have at least one point' });
  }

  route.status = RouteStatus.PENDING;
  await routeRepository.save(route);

  res.status(200).json({
    id: route.id,
    status: route.status,
    submittedAt: new Date(),
    message: 'Маршрут отправлен на модерацию. Ожидайте решения в течение 48 часов.',
  });
}));

// Получить историю выплат
router.get('/payouts', catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  const [payouts, total] = await payoutRepository.findAndCount({
    where: { authorId: req.user.id },
    order: { createdAt: 'DESC' },
    skip,
    take: limit,
  });

  res.status(200).json({
    data: payouts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

export default router;

