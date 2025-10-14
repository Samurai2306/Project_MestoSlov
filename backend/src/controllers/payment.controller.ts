import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { PaymentService } from '../services/payment.service';
import { catchAsync } from '../middleware/error.middleware';

const paymentService = new PaymentService();

export const createPayment = catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const { routeId, returnUrl } = req.body;

  const result = await paymentService.createPayment({
    routeId,
    userId: req.user.id,
    returnUrl,
  });

  res.status(201).json(result);
});

export const handleWebhook = catchAsync(async (req: AuthRequest, res: Response) => {
  const signature = req.headers['x-signature'] as string;
  
  await paymentService.handleWebhook(req.body, signature);

  res.status(200).json({ received: true });
});

export const getPaymentStatus = catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const { purchaseId } = req.params;

  const status = await paymentService.getPaymentStatus(purchaseId, req.user.id);

  res.status(200).json(status);
});

