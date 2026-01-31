import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

@Entity('notification_preferences')
export class NotificationPreference {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'boolean', name: 'notify_on_priority_only', default: false })
  notifyOnPriorityOnly!: boolean;

  @Column({ type: 'boolean', name: 'notify_on_whitelist_only', default: false })
  notifyOnWhitelistOnly!: boolean;

  @Column({ type: 'text', array: true, name: 'notify_on_keywords', nullable: true })
  notifyOnKeywords?: string[];

  @Column({ type: 'text', array: true, name: 'exclude_keywords', nullable: true })
  excludeKeywords?: string[];

  @Column({ type: 'integer', name: 'min_importance_score', default: 0 })
  minImportanceScore!: number;

  @Column({ 
    type: 'text', 
    name: 'notification_template',
    default: `📧 *New Email*

From: {sender}
Subject: {subject}

Summary:
{summary}

Priority: {priority}`
  })
  notificationTemplate!: string;

  @Column({ type: 'boolean', name: 'include_draft_response', default: true })
  includeDraftResponse!: boolean;

  @Column({ type: 'boolean', name: 'save_draft_to_email', default: true })
  saveDraftToEmail!: boolean;

  @Column({ type: 'boolean', name: 'auto_reply_enabled', default: false })
  autoReplyEnabled!: boolean;

  @Column({ type: 'integer', name: 'auto_reply_delay_minutes', default: 0 })
  autoReplyDelayMinutes!: number;

  @Column({ type: 'jsonb', name: 'custom_fields', default: {} })
  customFields!: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
