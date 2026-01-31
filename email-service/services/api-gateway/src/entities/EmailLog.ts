import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { User } from './User';
import { Notification } from './Notification';

export enum EmailStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUMMARIZED = 'summarized',
  FILTERED = 'filtered',
  SENT = 'sent',
  FAILED = 'failed',
}

@Entity('email_logs')
@Index(['userId', 'status'])
@Index(['messageId'])
export class EmailLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'varchar' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.emailLogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'message_id', type: 'varchar', unique: true })
  messageId!: string;

  @Column({ name: 'thread_id', type: 'varchar' })
  threadId!: string;

  @Column({ type: 'varchar' })
  from!: string;

  @Column({ type: 'varchar' })
  subject!: string;

  @Column({ type: 'text', nullable: true })
  snippet!: string | null;

  @Column({ name: 'body_text', type: 'text', nullable: true })
  bodyText!: string | null;

  @Column({ type: 'text', nullable: true })
  summary!: string | null;

  @Column({ name: 'draft_response', type: 'text', nullable: true })
  draftResponse!: string | null;

  @Column({ type: 'enum', enum: EmailStatus, default: EmailStatus.PENDING })
  status!: EmailStatus;

  @Column({ name: 'filter_matches', type: 'jsonb', nullable: true })
  filterMatches!: {
    whitelistEmails?: string[];
    whitelistPhrases?: string[];
    blacklistEmails?: string[];
    blacklistPhrases?: string[];
  } | null;

  @Column({ name: 'was_filtered', type: 'boolean', default: false })
  wasFiltered!: boolean;

  @Column({ name: 'filter_reason', type: 'text', nullable: true })
  filterReason!: string | null;

  @Column({ name: 'received_at', type: 'timestamp' })
  receivedAt!: Date;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  priority!: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => Notification, (notification) => notification.emailLog)
  notifications!: Notification[];
}
