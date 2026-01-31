import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

export enum EmailProvider {
  GMAIL = 'gmail',
  OUTLOOK = 'outlook',
  YAHOO = 'yahoo',
}

export interface AccountSettings {
  markAsRead: boolean;
  priorityOnly: boolean;
  includeAttachments: boolean;
  composeReply: boolean;
  replyAction: 'none' | 'draft' | 'auto';
  autoReplyDelay: number;
  summaryFormat: 'brief' | 'detailed' | 'bullets';
}

const defaultSettings: AccountSettings = {
  markAsRead: false,
  priorityOnly: false,
  includeAttachments: true,
  composeReply: false,
  replyAction: 'none',
  autoReplyDelay: 5,
  summaryFormat: 'brief',
};

@Entity('email_accounts')
export class EmailAccount {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'varchar' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.emailAccounts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'enum', enum: EmailProvider, default: EmailProvider.GMAIL })
  provider!: EmailProvider;

  @Column({ type: 'varchar' })
  email!: string;

  @Column({ name: 'access_token', type: 'text', nullable: true })
  accessToken!: string | null;

  @Column({ name: 'refresh_token', type: 'text', nullable: true })
  refreshToken!: string | null;

  @Column({ name: 'token_expires_at', type: 'timestamp', nullable: true })
  tokenExpiresAt!: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'auto_sync', type: 'boolean', default: true })
  autoSync!: boolean;

  @Column({ name: 'sync_interval_minutes', type: 'integer', default: 60 })
  syncIntervalMinutes!: number;

  @Column({ name: 'last_sync_at', type: 'timestamp', nullable: true })
  lastSyncAt!: Date | null;

  @Column({ name: 'last_history_id', type: 'varchar', nullable: true })
  lastHistoryId!: string | null;

  @Column({ name: 'settings', type: 'jsonb', default: defaultSettings })
  settings!: AccountSettings;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
