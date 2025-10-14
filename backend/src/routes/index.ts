import { Router } from 'express';
import authRoutes from './auth.routes';
import routeRoutes from './route.routes';
import userRoutes from './user.routes';
import paymentRoutes from './payment.routes';
import authorRoutes from './author.routes';
import adminRoutes from './admin.routes';

const router = Router();

// Подключаем маршруты
router.use('/auth', authRoutes);
router.use('/routes', routeRoutes);
router.use('/users', userRoutes);
router.use('/payments', paymentRoutes);
router.use('/author', authorRoutes);
router.use('/admin', adminRoutes);

export { router as routes };

