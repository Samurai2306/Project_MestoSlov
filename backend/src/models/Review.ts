import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from './User';
import { Route } from './Route';

@Entity('reviews')
@Unique(['userId', 'routeId'])
@Index(['routeId'])
@Index(['createdAt'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.reviews, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'route_id' })
  routeId!: string;

  @ManyToOne(() => Route, (route) => route.reviews, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'route_id' })
  route!: Route;

  // Оценка и отзыв
  @Column({ type: 'integer' })
  rating!: number;

  @Column({ type: 'text', nullable: true })
  comment?: string;

  // Модерация
  @Column({ name: 'is_moderated', default: false })
  isModerated!: boolean;

  @Column({ name: 'is_visible', default: true })
  isVisible!: boolean;

  // Временные метки
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

