import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { validate, schemas } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';
import Joi from 'joi';

const router = Router();

// Схемы валидации
const registerSchema = Joi.object({
  email: schemas.email.required(),
  password: schemas.password.required(),
  firstName: Joi.string().max(100).optional(),
  lastName: Joi.string().max(100).optional(),
  role: Joi.string().valid('user', 'author').optional(),
});

const loginSchema = Joi.object({
  email: schemas.email.required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: schemas.password.required(),
});

// Маршруты
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshSchema), authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.post('/change-password', authenticate, validate(changePasswordSchema), authController.changePassword);

export default router;

