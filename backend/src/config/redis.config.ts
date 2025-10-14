import Redis from 'ioredis';
import { config } from './app.config';
import { logger } from '../utils/logger';

export const redisClient = new Redis(config.redis.url, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  reconnectOnError(err) {
    const targetError = 'READONLY';
    if (err.message.includes(targetError)) {
      return true;
    }
    return false;
  },
});

redisClient.on('connect', () => {
  logger.info('Redis: Connecting...');
});

redisClient.on('ready', () => {
  logger.info('Redis: Ready');
});

redisClient.on('error', (err) => {
  logger.error('Redis Error:', err);
});

redisClient.on('close', () => {
  logger.warn('Redis: Connection closed');
});

// Утилиты для кэширования
export class CacheService {
  private static readonly DEFAULT_TTL = 3600; // 1 час

  static async get<T>(key: string): Promise<T | null> {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  }

  static async set(key: string, value: any, ttl: number = this.DEFAULT_TTL): Promise<void> {
    await redisClient.setex(key, ttl, JSON.stringify(value));
  }

  static async del(key: string): Promise<void> {
    await redisClient.del(key);
  }

  static async delPattern(pattern: string): Promise<void> {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(...keys);
    }
  }

  // Специфичные методы для кэша маршрутов
  static async cacheRoute(routeId: string, data: any): Promise<void> {
    await this.set(`route:details:${routeId}`, data, 3600); // 1 час
  }

  static async getCachedRoute(routeId: string): Promise<any> {
    return this.get(`route:details:${routeId}`);
  }

  static async invalidateRoute(routeId: string): Promise<void> {
    await this.del(`route:details:${routeId}`);
    await this.delPattern('routes:catalog:*'); // Инвалидируем все списки
  }

  // JWT Blacklist
  static async addToBlacklist(token: string, expiresIn: number): Promise<void> {
    await redisClient.setex(`jwt:blacklist:${token}`, expiresIn, '1');
  }

  static async isBlacklisted(token: string): Promise<boolean> {
    const result = await redisClient.get(`jwt:blacklist:${token}`);
    return result === '1';
  }
}

