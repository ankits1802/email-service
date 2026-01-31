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

  @Column({ type: 'varchar' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.whatsappConfigs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'text' })
  accessToken!: string;

  @Column({ type: 'varchar' })
  phoneNumberId!: string;

  @Column({ type: 'varchar' })
  businessAccountId!: string;

  @Column({ type: 'varchar' })
  recipientPhoneNumber!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: true })
  deliveryEnabled!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  controls!: {
    paused?: boolean;
    pausedUntil?: Date;
    allowedCommands?: string[];
    quietHoursStart?: string; // HH:mm format
    quietHoursEnd?: string; // HH:mm format
  } | null;

  @Column({ type: 'timestamp', nullable: true })
  lastMessageSentAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  messagesSentToday!: number;

  @Column({ type: 'integer', default: 100 })
  dailyMessageLimit!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => Notification, (notification) => notification.whatsappConfig)
  notifications!: Notification[];
}
