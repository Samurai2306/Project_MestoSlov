import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from './User';
import { Route } from './Route';

export enum PurchaseStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

@Entity('purchases')
@Unique(['userId', 'routeId'])
@Index(['status'])
@Index(['createdAt'])
@Index(['paymentProviderId'])
export class Purchase {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.purchases, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'route_id' })
  routeId!: string;

  @ManyToOne(() => Route, (route) => route.purchases, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'route_id' })
  route!: Route;

  // Финансы
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ length: 3, default: 'RUB' })
  currency!: string;

  // Интеграция с платежной системой
  @Column({ name: 'payment_provider', length: 50, default: 'yookassa' })
  paymentProvider!: string;

  @Column({ name: 'payment_provider_id', length: 255, unique: true, nullable: true })
  paymentProviderId?: string;

  @Column({ name: 'payment_method', length: 50, nullable: true })
  paymentMethod?: string;

  // Статус
  @Column({
    type: 'enum',
    enum: PurchaseStatus,
    default: PurchaseStatus.PENDING,
  })
  status!: PurchaseStatus;

  // Метаданные (JSON)
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  // Временные метки
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt?: Date;
}

