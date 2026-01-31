import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from './User';
import { Notification } from './Notification';

@Entity('whatsapp_configs')
export class WhatsAppConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'varchar' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.whatsappConfigs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'access_token', type: 'text' })
  accessToken!: string;

  @Column({ name: 'phone_number_id', type: 'varchar' })
  phoneNumberId!: string;

  @Column({ name: 'business_account_id', type: 'varchar' })
  businessAccountId!: string;

  @Column({ name: 'recipient_phone_number', type: 'varchar' })
  recipientPhoneNumber!: string;

  @Column({ name: 'is_active', default: true })
  isActive!: boolean;

  @Column({ name: 'delivery_enabled', default: true })
  deliveryEnabled!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  controls!: {
    paused?: boolean;
    pausedUntil?: Date;
    allowedCommands?: string[];
    quietHoursStart?: string; // HH:mm format
    quietHoursEnd?: string; // HH:mm format
  } | null;

  @Column({ name: 'last_message_sent_at', type: 'timestamp', nullable: true })
  lastMessageSentAt!: Date | null;

  @Column({ name: 'messages_sent_today', type: 'integer', default: 0 })
  messagesSentToday!: number;

  @Column({ name: 'daily_message_limit', type: 'integer', default: 100 })
  dailyMessageLimit!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => Notification, (notification) => notification.whatsappConfig)
  notifications!: Notification[];
}
