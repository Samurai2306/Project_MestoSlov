import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';

export enum PayoutStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Entity('payouts')
@Index(['authorId'])
@Index(['status'])
@Index(['periodStart', 'periodEnd'])
@Index(['createdAt'])
export class Payout {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'author_id' })
  authorId!: string;

  @ManyToOne(() => User, (user) => user.payouts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author!: User;

  // Финансы
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ length: 3, default: 'RUB' })
  currency!: string;

  // Период выплаты
  @Column({ name: 'period_start', type: 'date' })
  periodStart!: Date;

  @Column({ name: 'period_end', type: 'date' })
  periodEnd!: Date;

  // Детали
  @Column({ name: 'purchases_count', type: 'integer', default: 0 })
  purchasesCount!: number;

  @Column({ name: 'total_revenue', type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalRevenue?: number;

  @Column({ name: 'platform_fee', type: 'decimal', precision: 10, scale: 2, nullable: true })
  platformFee?: number;

  // Статус
  @Column({
    type: 'enum',
    enum: PayoutStatus,
    default: PayoutStatus.PENDING,
  })
  status!: PayoutStatus;

  // Банковские реквизиты (зашифрованные)
  @Column({ name: 'bank_details_encrypted', type: 'text', nullable: true })
  bankDetailsEncrypted?: string;

  // Временные метки
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt?: Date;

  // Метаданные
  @Column({ name: 'transaction_id', length: 255, nullable: true })
  transactionId?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;
}

