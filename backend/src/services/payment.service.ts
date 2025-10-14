import axios from 'axios';
import crypto from 'crypto';
import { AppDataSource } from '../config/database.config';
import { Purchase, PurchaseStatus } from '../models/Purchase';
import { Route } from '../models/Route';
import { Payout, PayoutStatus } from '../models/Payout';
import { AppError } from '../middleware/error.middleware';
import { config } from '../config/app.config';
import { logger } from '../utils/logger';

interface CreatePaymentInput {
  routeId: string;
  userId: string;
  returnUrl: string;
}

interface YooKassaPayment {
  id: string;
  status: string;
  amount: {
    value: string;
    currency: string;
  };
  confirmation: {
    type: string;
    confirmation_url: string;
  };
  metadata: Record<string, any>;
}

interface YooKassaWebhook {
  type: string;
  event: string;
  object: {
    id: string;
    status: string;
    amount: {
      value: string;
      currency: string;
    };
    metadata: {
      purchaseId: string;
    };
  };
}

export class PaymentService {
  private purchaseRepository = AppDataSource.getRepository(Purchase);
  private routeRepository = AppDataSource.getRepository(Route);
  private payoutRepository = AppDataSource.getRepository(Payout);

  private yooKassaApiUrl = 'https://api.yookassa.ru/v3';
  private yooKassaAuth = Buffer.from(
    `${config.yookassa.shopId}:${config.yookassa.secretKey}`
  ).toString('base64');

  /**
   * Создать платеж в ЮKassa
   */
  async createPayment(input: CreatePaymentInput): Promise<any> {
    // Проверяем маршрут
    const route = await this.routeRepository.findOne({
      where: { id: input.routeId },
    });

    if (!route) {
      throw new AppError(404, 'Route not found');
    }

    // Проверяем, не куплен ли уже маршрут
    const existingPurchase = await this.purchaseRepository.findOne({
      where: {
        userId: input.userId,
        routeId: input.routeId,
        status: PurchaseStatus.COMPLETED,
      },
    });

    if (existingPurchase) {
      throw new AppError(409, 'You have already purchased this route');
    }

    // Создаем запись о покупке
    const purchase = this.purchaseRepository.create({
      userId: input.userId,
      routeId: input.routeId,
      amount: route.price,
      currency: 'RUB',
      status: PurchaseStatus.PENDING,
    });

    await this.purchaseRepository.save(purchase);

    try {
      // Создаем платеж в ЮKassa
      const idempotenceKey = crypto.randomUUID();
      
      const response = await axios.post<YooKassaPayment>(
        `${this.yooKassaApiUrl}/payments`,
        {
          amount: {
            value: route.price.toFixed(2),
            currency: 'RUB',
          },
          confirmation: {
            type: 'redirect',
            return_url: input.returnUrl,
          },
          capture: true, // Автоматическое списание
          description: `Покупка маршрута: ${route.title}`,
          metadata: {
            purchaseId: purchase.id,
            routeId: route.id,
            userId: input.userId,
          },
        },
        {
          headers: {
            'Authorization': `Basic ${this.yooKassaAuth}`,
            'Idempotence-Key': idempotenceKey,
            'Content-Type': 'application/json',
          },
        }
      );

      // Обновляем purchase с ID от ЮKassa
      purchase.paymentProviderId = response.data.id;
      await this.purchaseRepository.save(purchase);

      return {
        purchaseId: purchase.id,
        payment: {
          id: response.data.id,
          status: response.data.status,
          amount: parseFloat(response.data.amount.value),
          currency: response.data.amount.currency,
          confirmationUrl: response.data.confirmation.confirmation_url,
        },
      };
    } catch (error: any) {
      logger.error('YooKassa payment creation failed:', error.response?.data || error);
      
      // Помечаем покупку как failed
      purchase.status = PurchaseStatus.FAILED;
      await this.purchaseRepository.save(purchase);

      throw new AppError(500, 'Failed to create payment');
    }
  }

  /**
   * Обработать webhook от ЮKassa
   */
  async handleWebhook(webhook: YooKassaWebhook, signature?: string): Promise<void> {
    // Верифицируем webhook (опционально, если настроен webhook secret)
    if (config.yookassa.webhookSecret && signature) {
      // Проверка подписи
      // const isValid = this.verifyWebhookSignature(webhook, signature);
      // if (!isValid) {
      //   throw new AppError(403, 'Invalid webhook signature');
      // }
    }

    if (webhook.event === 'payment.succeeded') {
      await this.handleSuccessfulPayment(webhook.object);
    } else if (webhook.event === 'payment.canceled') {
      await this.handleCanceledPayment(webhook.object);
    }
  }

  /**
   * Обработать успешный платеж
   */
  private async handleSuccessfulPayment(paymentData: any): Promise<void> {
    const { purchaseId } = paymentData.metadata;

    const purchase = await this.purchaseRepository.findOne({
      where: { id: purchaseId },
      relations: ['route', 'route.author'],
    });

    if (!purchase) {
      logger.error(`Purchase not found: ${purchaseId}`);
      return;
    }

    if (purchase.status === PurchaseStatus.COMPLETED) {
      // Уже обработано
      return;
    }

    // Обновляем статус покупки
    purchase.status = PurchaseStatus.COMPLETED;
    purchase.completedAt = new Date();
    purchase.paymentMethod = paymentData.payment_method?.type;
    await this.purchaseRepository.save(purchase);

    // Обновляем счетчик покупок у маршрута
    await this.routeRepository.increment(
      { id: purchase.routeId },
      'purchasesCount',
      1
    );

    // Создаем выплату для автора (70% от суммы)
    await this.createPayout(purchase);

    logger.info(`Payment successful: Purchase ${purchaseId}`);
  }

  /**
   * Обработать отмененный платеж
   */
  private async handleCanceledPayment(paymentData: any): Promise<void> {
    const { purchaseId } = paymentData.metadata;

    await this.purchaseRepository.update(
      { id: purchaseId },
      { status: PurchaseStatus.FAILED }
    );

    logger.info(`Payment canceled: Purchase ${purchaseId}`);
  }

  /**
   * Создать выплату для автора
   */
  private async createPayout(purchase: Purchase): Promise<void> {
    const authorAmount = purchase.amount * 0.7; // 70% автору
    const platformFee = purchase.amount * 0.3; // 30% платформе

    const today = new Date();
    const periodStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const periodEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    // Проверяем, есть ли уже выплата за этот период
    let payout = await this.payoutRepository.findOne({
      where: {
        authorId: purchase.route.authorId,
        periodStart,
        periodEnd,
      },
    });

    if (payout) {
      // Обновляем существующую выплату
      payout.amount += authorAmount;
      payout.totalRevenue = (payout.totalRevenue || 0) + purchase.amount;
      payout.platformFee = (payout.platformFee || 0) + platformFee;
      payout.purchasesCount += 1;
    } else {
      // Создаем новую выплату
      payout = this.payoutRepository.create({
        authorId: purchase.route.authorId,
        amount: authorAmount,
        totalRevenue: purchase.amount,
        platformFee,
        purchasesCount: 1,
        periodStart,
        periodEnd,
        status: PayoutStatus.PENDING,
      });
    }

    await this.payoutRepository.save(payout);
  }

  /**
   * Получить статус платежа
   */
  async getPaymentStatus(purchaseId: string, userId: string): Promise<any> {
    const purchase = await this.purchaseRepository.findOne({
      where: { id: purchaseId, userId },
      relations: ['route'],
    });

    if (!purchase) {
      throw new AppError(404, 'Purchase not found');
    }

    return {
      purchaseId: purchase.id,
      status: purchase.status,
      amount: purchase.amount,
      route: {
        id: purchase.route.id,
        title: purchase.route.title,
      },
      createdAt: purchase.createdAt,
      completedAt: purchase.completedAt,
    };
  }

  /**
   * Верификация подписи webhook (если нужна)
   */
  private verifyWebhookSignature(webhook: any, signature: string): boolean {
    const hmac = crypto.createHmac('sha256', config.yookassa.webhookSecret);
    const data = JSON.stringify(webhook);
    const expectedSignature = hmac.update(data).digest('hex');
    return signature === expectedSignature;
  }
}

