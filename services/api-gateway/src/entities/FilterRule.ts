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

export enum FilterType {
  WHITELIST_EMAIL = 'whitelist_email',
  WHITELIST_PHRASE = 'whitelist_phrase',
  BLACKLIST_EMAIL = 'blacklist_email',
  BLACKLIST_PHRASE = 'blacklist_phrase',
}

export enum FilterPriority {
  HIGHEST = 1,
  HIGH = 2,
  MEDIUM = 3,
  LOW = 4,
}

@Entity('filter_rules')
@Index(['userId', 'type'])
export class FilterRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  userId: string;

  @ManyToOne(() => User, (user) => user.filterRules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: FilterType })
  type: FilterType;

  @Column({ type: 'varchar' })
  value: string;

  @Column({ type: 'enum', enum: FilterPriority })
  priority: FilterPriority;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isCaseSensitive: boolean;

  @Column({ type: 'boolean', default: false })
  isRegex: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'integer', default: 0 })
  matchCount: number;

  @Column({ type: 'timestamp', nullable: true })
  lastMatchedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
