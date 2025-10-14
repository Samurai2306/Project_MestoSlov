import { Router } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.middleware';
import { UserRole } from '../models/User';
import { catchAsync } from '../middleware/error.middleware';
import { Response } from 'express';
import { AppDataSource } from '../config/database.config';
import { Route, RouteStatus } from '../models/Route';
import { User } from '../models/User';
import { Purchase, PurchaseStatus } from '../models/Purchase';

const router = Router();
const routeRepository = AppDataSource.getRepository(Route);
const userRepository = AppDataSource.getRepository(User);
const purchaseRepository = AppDataSource.getRepository(Purchase);

// Все маршруты требуют роль админа
router.use(authenticate, authorize(UserRole.ADMIN));

// Получить маршруты на модерации
router.get('/routes/pending', catchAsync(async (req: AuthRequest, res: Response) => {
  const routes = await routeRepository.find({
    where: { status: RouteStatus.PENDING },
    relations: ['author'],
    order: { createdAt: 'ASC' },
  });

  const data = routes.map((route) => ({
    id: route.id,
    title: route.title,
    author: {
      id: route.author.id,
      firstName: route.author.firstName,
      lastName: route.author.lastName,
      email: route.author.email,
    },
    city: route.city,
    pointsCount: route.pointsCount,
    submittedAt: route.updatedAt,
  }));

  res.status(200).json({ data });
}));

// Одобрить маршрут
router.post('/routes/:id/approve', catchAsync(async (req: AuthRequest, res: Response) => {
  const route = await routeRepository.findOne({
    where: { id: req.params.id },
  });

  if (!route) {
    return res.status(404).json({ message: 'Route not found' });
  }

  route.status = RouteStatus.PUBLISHED;
  route.publishedAt = new Date();
  await routeRepository.save(route);

  res.status(200).json({
    id: route.id,
    status: route.status,
    publishedAt: route.publishedAt,
    message: 'Маршрут успешно опубликован',
  });
}));

// Отклонить маршрут
router.post('/routes/:id/reject', catchAsync(async (req: AuthRequest, res: Response) => {
  const { reason } = req.body;

  const route = await routeRepository.findOne({
    where: { id: req.params.id },
  });

  if (!route) {
    return res.status(404).json({ message: 'Route not found' });
  }

  route.status = RouteStatus.REJECTED;
  route.rejectionReason = reason;
  await routeRepository.save(route);

  res.status(200).json({
    id: route.id,
    status: route.status,
    rejectionReason: route.rejectionReason,
    message: 'Маршрут отклонен. Автор получит уведомление.',
  });
}));

// Получить аналитику платформы
router.get('/analytics', catchAsync(async (req: AuthRequest, res: Response) => {
  // Общее количество пользователей
  const totalUsers = await userRepository.count();
  const totalAuthors = await userRepository.count({
    where: { role: UserRole.AUTHOR },
  });

  // Маршруты
  const totalRoutes = await routeRepository.count();
  const publishedRoutes = await routeRepository.count({
    where: { status: RouteStatus.PUBLISHED },
  });

  // Продажи
  const allPurchases = await purchaseRepository.find({
    where: { status: PurchaseStatus.COMPLETED },
  });

  const totalSales = allPurchases.length;
  const totalRevenue = allPurchases.reduce((sum, p) => sum + Number(p.amount), 0);
  const platformRevenue = totalRevenue * 0.3;

  // За последние 30 дней
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const newUsers = await userRepository.count({
    where: {
      createdAt: new Date(thirtyDaysAgo.getTime()) as any,
    },
  });

  const newRoutes = await routeRepository.count({
    where: {
      createdAt: new Date(thirtyDaysAgo.getTime()) as any,
    },
  });

  const recentPurchases = allPurchases.filter(
    (p) => new Date(p.createdAt) >= thirtyDaysAgo
  );
  const recentRevenue = recentPurchases.reduce((sum, p) => sum + Number(p.amount), 0);

  res.status(200).json({
    overview: {
      totalUsers,
      totalAuthors,
      totalRoutes,
      publishedRoutes,
      totalSales,
      totalRevenue: totalRevenue.toFixed(2),
      platformRevenue: platformRevenue.toFixed(2),
    },
    periodStats: {
      period: 'last_30_days',
      newUsers,
      newRoutes,
      sales: recentPurchases.length,
      revenue: recentRevenue.toFixed(2),
    },
  });
}));

export default router;

