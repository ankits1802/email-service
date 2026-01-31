import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';
import { EmailLog } from './EmailLog';
import { WhatsAppConfig } from './WhatsAppConfig';
import { TelegramConfig } from './TelegramConfig';

export enum NotificationStatus {
  PENDING = 'pending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
}

@Entity('notifications')
@Index(['userId'])
@Index(['emailLogId'])
@Index(['whatsappConfigId'])
@Index(['telegramConfigId'])
@Index(['channel'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'varchar' })
  emailLogId!: string;

  @ManyToOne(() => EmailLog, (emailLog) => emailLog.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'emailLogId' })
  emailLog!: EmailLog;

  @Column({ type: 'varchar', default: 'whatsapp' })
  channel!: string; // 'whatsapp' or 'telegram'

  @Column({ type: 'varchar', nullable: true })
  whatsappConfigId!: string | null;

  @ManyToOne(() => WhatsAppConfig, (whatsappConfig) => whatsappConfig.notifications, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'whatsappConfigId' })
  whatsappConfig!: WhatsAppConfig | null;

  @Column({ type: 'varchar', nullable: true })
  telegramConfigId!: string | null;

  @ManyToOne(() => TelegramConfig, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'telegramConfigId' })
  telegramConfig!: TelegramConfig | null;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'enum', enum: NotificationStatus, default: NotificationStatus.PENDING })
  status!: NotificationStatus;

  @Column({ type: 'varchar', nullable: true })
  whatsappMessageId!: string | null;

  @Column({ type: 'text', nullable: true })
  errorMessage!: string | null;

  @Column({ type: 'integer', default: 0 })
  retryCount!: number;

  @Column({ type: 'timestamp', nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  deliveredAt!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  readAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
