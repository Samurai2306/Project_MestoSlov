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
import { Route } from './Route';

@Entity('route_points')
@Unique(['routeId', 'sequenceNumber'])
@Index(['routeId'])
export class RoutePoint {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'route_id' })
  routeId!: string;

  @ManyToOne(() => Route, (route) => route.points, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'route_id' })
  route!: Route;

  // Порядок точек на маршруте
  @Column({ name: 'sequence_number', type: 'integer' })
  sequenceNumber!: number;

  // Геолокация
  @Column({ type: 'decimal', precision: 10, scale: 8 })
  lat!: number;

  @Column({ type: 'decimal', precision: 11, scale: 8 })
  lng!: number;

  // Контент точки
  @Column({ length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  // Аудио
  @Column({ name: 'audio_url', length: 500 })
  audioUrl!: string;

  @Column({ name: 'audio_duration_seconds', type: 'integer' })
  audioDurationSeconds!: number;

  @Column({ name: 'audio_file_size_bytes', type: 'bigint', nullable: true })
  audioFileSizeBytes?: number;

  // Текстовая расшифровка
  @Column({ type: 'text', nullable: true })
  transcript?: string;

  // Параметры триггера
  @Column({ name: 'trigger_radius_meters', type: 'integer', default: 50 })
  triggerRadiusMeters!: number;

  // Временные метки
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

