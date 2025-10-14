import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// Схемы валидации
const createPaymentSchema = Joi.object({
  routeId: Joi.string().uuid().required(),
  returnUrl: Joi.string().uri().required(),
});

// Маршруты
router.post('/create', authenticate, validate(createPaymentSchema), paymentController.createPayment);
router.post('/webhook', paymentController.handleWebhook); // Публичный для ЮKassa
router.get('/status/:purchaseId', authenticate, paymentController.getPaymentStatus);

export default router;

