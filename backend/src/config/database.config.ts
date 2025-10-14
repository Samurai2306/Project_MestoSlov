import { DataSource } from 'typeorm';
import { config } from './app.config';
import { User } from '../models/User';
import { Route } from '../models/Route';
import { RoutePoint } from '../models/RoutePoint';
import { Purchase } from '../models/Purchase';
import { Payout } from '../models/Payout';
import { Review } from '../models/Review';
import { RouteAnalytics } from '../models/RouteAnalytics';
import { RefreshToken } from '../models/RefreshToken';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: config.database.url,
  synchronize: false, // ВАЖНО: false в продакшене
  logging: config.nodeEnv === 'development',
  entities: [
    User,
    Route,
    RoutePoint,
    Purchase,
    Payout,
    Review,
    RouteAnalytics,
    RefreshToken,
  ],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: [],
  extra: {
    // Connection pool settings
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
});

