import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { EmailAccount } from './EmailAccount';
import { WhatsAppConfig } from './WhatsAppConfig';
import { FilterRule } from './FilterRule';
import { EmailLog } from './EmailLog';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  email!: string;

  @Column({ type: 'varchar', nullable: true })
  name!: string | null;

  @Column({ type: 'text', nullable: true })
  profilePicture!: string | null;

  @Column({ type: 'varchar', unique: true })
  googleId!: string;

  @Column({ type: 'text', nullable: true })
  googleAccessToken!: string | null;

  @Column({ type: 'text', nullable: true })
  googleRefreshToken!: string | null;

  @Column({ type: 'varchar', nullable: true })
  timezone!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: number | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'boolean', default: true })
  notificationsEnabled!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  preferences!: {
    emailCheckInterval?: number;
    summaryLength?: 'short' | 'medium' | 'long';
    language?: string;
    enableDraftResponses?: boolean;
  } | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt!: Date | null;

  @OneToMany(() => EmailAccount, (emailAccount) => emailAccount.user)
  emailAccounts!: EmailAccount[];

  @OneToMany(() => WhatsAppConfig, (whatsappConfig) => whatsappConfig.user)
  whatsappConfigs!: WhatsAppConfig[];

  @OneToMany(() => FilterRule, (filterRule) => filterRule.user)
  filterRules!: FilterRule[];

  @OneToMany(() => EmailLog, (emailLog) => emailLog.user)
  emailLogs!: EmailLog[];
}
