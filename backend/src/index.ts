import 'reflect-metadata';
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/app.config';
import { AppDataSource } from './config/database.config';
import { redisClient } from './config/redis.config';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/error.middleware';
import { routes } from './routes';

const app: Application = express();

// Инициализация приложения
async function bootstrap() {
  try {
    // Подключение к PostgreSQL
    await AppDataSource.initialize();
    logger.info('✅ PostgreSQL connected successfully');

    // Подключение к Redis
    await redisClient.connect();
    logger.info('✅ Redis connected successfully');

    // Middleware
    app.use(helmet());
    app.use(cors({
      origin: config.frontendUrl,
      credentials: true
    }));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) }
    }));

    // Health check
    app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    });

    // API Routes
    app.use('/api', routes);

    // Error handling
    app.use(errorHandler);

    // Запуск сервера
    app.listen(config.port, () => {
      logger.info(`🚀 Server running on port ${config.port}`);
      logger.info(`📍 Environment: ${config.nodeEnv}`);
      logger.info(`🌐 Frontend URL: ${config.frontendUrl}`);
    });

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Обработка необработанных ошибок
process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Rejection:', reason);
  throw reason;
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing gracefully...');
  await AppDataSource.destroy();
  await redisClient.quit();
  process.exit(0);
});

// Запуск
bootstrap();

