import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';
import { RoutePoint } from './RoutePoint';
import { Purchase } from './Purchase';
import { Review } from './Review';
import { RouteAnalytics } from './RouteAnalytics';

export enum RouteStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  PUBLISHED = 'published',
  REJECTED = 'rejected',
  ARCHIVED = 'archived',
}

export enum RouteDifficulty {
  EASY = 'легкий',
  MEDIUM = 'средний',
  HARD = 'сложный',
}

export enum PricingType {
  ONE_TIME = 'one_time',
  SUBSCRIPTION = 'subscription',
}

@Entity('routes')
@Index(['city'])
@Index(['theme'])
@Index(['status'])
@Index(['rating'])
@Index(['publishedAt'])
export class Route {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'author_id' })
  authorId!: string;

  @ManyToOne(() => User, (user) => user.routes)
  @JoinColumn({ name: 'author_id' })
  author!: User;

  // Основная информация
  @Column({ length: 255 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'cover_image_url', length: 500, nullable: true })
  coverImageUrl?: string;

  // Категоризация
  @Column({ length: 100 })
  city!: string;

  @Column({ length: 100, nullable: true })
  theme?: string;

  @Column({
    type: 'enum',
    enum: RouteDifficulty,
    nullable: true,
  })
  difficulty?: RouteDifficulty;

  // Характеристики
  @Column({ name: 'duration_minutes', type: 'integer' })
  durationMinutes!: number;

  @Column({ name: 'distance_km', type: 'decimal', precision: 10, scale: 2, nullable: true })
  distanceKm?: number;

  @Column({ name: 'points_count', type: 'integer', default: 0 })
  pointsCount!: number;

  // Ценообразование
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: number;

  @Column({
    name: 'pricing_type',
    type: 'enum',
    enum: PricingType,
    default: PricingType.ONE_TIME,
  })
  pricingType!: PricingType;

  // Статус
  @Column({
    type: 'enum',
    enum: RouteStatus,
    default: RouteStatus.DRAFT,
  })
  status!: RouteStatus;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason?: string;

  // Метрики
  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating!: number;

  @Column({ name: 'reviews_count', type: 'integer', default: 0 })
  reviewsCount!: number;

  @Column({ name: 'purchases_count', type: 'integer', default: 0 })
  purchasesCount!: number;

  @Column({ name: 'views_count', type: 'integer', default: 0 })
  viewsCount!: number;

  // Временные метки
  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  // Relationships
  @OneToMany(() => RoutePoint, (point) => point.route)
  points!: RoutePoint[];

  @OneToMany(() => Purchase, (purchase) => purchase.route)
  purchases!: Purchase[];

  @OneToMany(() => Review, (review) => review.route)
  reviews!: Review[];

  @OneToMany(() => RouteAnalytics, (analytics) => analytics.route)
  analytics!: RouteAnalytics[];
}

