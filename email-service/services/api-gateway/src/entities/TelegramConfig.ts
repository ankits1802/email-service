import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

@Entity('telegram_configs')
export class TelegramConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'text', name: 'bot_token' })
  botToken!: string; // Encrypted

  @Column({ type: 'varchar', name: 'chat_id' })
  chatId!: string;

  @Column({ type: 'boolean', name: 'is_enabled', default: true })
  isEnabled!: boolean;

  @Column({ type: 'boolean', name: 'is_paused', default: false })
  isPaused!: boolean;

  @Column({ type: 'time', name: 'quiet_hours_start', nullable: true })
  quietHoursStart?: string;

  @Column({ type: 'time', name: 'quiet_hours_end', nullable: true })
  quietHoursEnd?: string;

  @Column({ type: 'integer', name: 'daily_message_limit', default: 100 })
  dailyMessageLimit!: number;

  @Column({ type: 'integer', name: 'messages_sent_today', default: 0 })
  messagesSentToday!: number;

  @Column({ type: 'date', name: 'last_reset_date', default: () => 'CURRENT_DATE' })
  lastResetDate!: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
