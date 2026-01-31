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

  @Column({ name: 'user_id', type: 'varchar', nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'email_log_id', type: 'varchar' })
  emailLogId!: string;

  @ManyToOne(() => EmailLog, (emailLog) => emailLog.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'email_log_id' })
  emailLog!: EmailLog;

  @Column({ type: 'varchar', default: 'whatsapp' })
  channel!: string; // 'whatsapp' or 'telegram'

  @Column({ name: 'whatsapp_config_id', type: 'varchar', nullable: true })
  whatsappConfigId!: string | null;

  @ManyToOne(() => WhatsAppConfig, (whatsappConfig) => whatsappConfig.notifications, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'whatsapp_config_id' })
  whatsappConfig!: WhatsAppConfig | null;

  @Column({ name: 'telegram_config_id', type: 'varchar', nullable: true })
  telegramConfigId!: string | null;

  @ManyToOne(() => TelegramConfig, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'telegram_config_id' })
  telegramConfig!: TelegramConfig | null;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'enum', enum: NotificationStatus, default: NotificationStatus.PENDING })
  status!: NotificationStatus;

  @Column({ name: 'whatsapp_message_id', type: 'varchar', nullable: true })
  whatsappMessageId!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  @Column({ name: 'retry_count', type: 'integer', default: 0 })
  retryCount!: number;

  @Column({ name: 'sent_at', type: 'timestamp', nullable: true })
  sentAt!: Date | null;

  @Column({ name: 'delivered_at', type: 'timestamp', nullable: true })
  deliveredAt!: Date | null;

  @Column({ name: 'read_at', type: 'timestamp', nullable: true })
  readAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
