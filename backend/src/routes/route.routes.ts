import { Router } from 'express';
import * as routeController from '../controllers/route.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Публичные маршруты
router.get('/', routeController.getRoutes);
router.get('/cities', routeController.getCities);
router.get('/themes', routeController.getThemes);
router.get('/:id', routeController.getRouteById);

// Защищенные маршруты
router.get('/:id/content', authenticate, routeController.getRouteContent);

export default router;

