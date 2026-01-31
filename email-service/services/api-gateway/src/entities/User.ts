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

  @Column({ name: 'profile_picture', type: 'text', nullable: true })
  profilePicture!: string | null;

  @Column({ name: 'google_id', type: 'varchar', unique: true })
  googleId!: string;

  @Column({ name: 'google_access_token', type: 'text', nullable: true })
  googleAccessToken!: string | null;

  @Column({ name: 'google_refresh_token', type: 'text', nullable: true })
  googleRefreshToken!: string | null;

  @Column({ type: 'varchar', nullable: true })
  timezone!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: number | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'notifications_enabled', type: 'boolean', default: true })
  notificationsEnabled!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  preferences!: {
    emailCheckInterval?: number;
    summaryLength?: 'short' | 'medium' | 'long';
    language?: string;
    enableDraftResponses?: boolean;
    summaryOrder?: 'latest-to-oldest' | 'oldest-to-latest';
  } | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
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
