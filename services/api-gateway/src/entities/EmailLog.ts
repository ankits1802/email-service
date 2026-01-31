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

  @Column({ type: 'varchar' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.emailLogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'varchar', unique: true })
  messageId!: string;

  @Column({ type: 'varchar' })
  threadId!: string;

  @Column({ type: 'varchar' })
  from!: string;

  @Column({ type: 'varchar' })
  subject!: string;

  @Column({ type: 'text', nullable: true })
  snippet!: string | null;

  @Column({ type: 'text', nullable: true })
  bodyText!: string | null;

  @Column({ type: 'text', nullable: true })
  summary!: string | null;

  @Column({ type: 'text', nullable: true })
  draftResponse!: string | null;

  @Column({ type: 'enum', enum: EmailStatus, default: EmailStatus.PENDING })
  status!: EmailStatus;

  @Column({ type: 'jsonb', nullable: true })
  filterMatches!: {
    whitelistEmails?: string[];
    whitelistPhrases?: string[];
    blacklistEmails?: string[];
    blacklistPhrases?: string[];
  } | null;

  @Column({ type: 'boolean', default: false })
  wasFiltered!: boolean;

  @Column({ type: 'text', nullable: true })
  filterReason!: string | null;

  @Column({ type: 'timestamp' })
  receivedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  processedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  priority!: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, any> | null;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToMany(() => Notification, (notification) => notification.emailLog)
  notifications!: Notification[];
}
