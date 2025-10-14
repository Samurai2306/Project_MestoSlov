import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Route } from './Route';
import { User } from './User';

export enum AnalyticsEventType {
  VIEW = 'view',
  PLAY = 'play',
  COMPLETE = 'complete',
  DOWNLOAD_OFFLINE = 'download_offline',
}

@Entity('route_analytics')
@Index(['routeId'])
@Index(['eventType'])
@Index(['createdAt'])
export class RouteAnalytics {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'route_id' })
  routeId!: string;

  @ManyToOne(() => Route, (route) => route.analytics, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'route_id' })
  route!: Route;

  @Column({ name: 'user_id', nullable: true })
  userId?: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  // Тип события
  @Column({
    name: 'event_type',
    type: 'enum',
    enum: AnalyticsEventType,
  })
  eventType!: AnalyticsEventType;

  // Геолокация события (опционально)
  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  lat?: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  lng?: number;

  // Метаданные
  @Column({ name: 'device_type', length: 50, nullable: true })
  deviceType?: string;

  @Column({ length: 100, nullable: true })
  browser?: string;

  // Временная метка
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

