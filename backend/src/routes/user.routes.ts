import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';
import { Response } from 'express';
import { AppDataSource } from '../config/database.config';
import { User } from '../models/User';
import { Purchase, PurchaseStatus } from '../models/Purchase';

const router = Router();
const userRepository = AppDataSource.getRepository(User);
const purchaseRepository = AppDataSource.getRepository(Purchase);

// Получить профиль текущего пользователя
router.get('/me', authenticate, catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = await userRepository.findOne({ where: { id: req.user.id } });
  
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.status(200).json(user);
}));

// Обновить профиль
router.put('/me', authenticate, catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const { firstName, lastName, bio, avatarUrl } = req.body;

  const user = await userRepository.findOne({ where: { id: req.user.id } });
  
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  // Обновляем только разрешенные поля
  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (bio !== undefined) user.bio = bio;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

  await userRepository.save(user);

  res.status(200).json(user);
}));

// Получить купленные маршруты
router.get('/me/purchases', authenticate, catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [purchases, total] = await purchaseRepository.findAndCount({
    where: { 
      userId: req.user.id,
      status: PurchaseStatus.COMPLETED,
    },
    relations: ['route'],
    order: { createdAt: 'DESC' },
    skip,
    take: limit,
  });

  const data = purchases.map((p) => ({
    id: p.id,
    route: {
      id: p.route.id,
      title: p.route.title,
      coverImageUrl: p.route.coverImageUrl,
      city: p.route.city,
    },
    amount: p.amount,
    purchasedAt: p.completedAt,
  }));

  res.status(200).json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

export default router;

