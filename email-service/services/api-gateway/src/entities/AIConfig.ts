import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

@Entity('ai_configs')
export class AIConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', default: 'openai' })
  provider!: string; // 'openai', 'anthropic', 'gemini', 'xai', 'deepseek', 'zai'

  @Column({ type: 'varchar', default: 'gpt-4-turbo-preview' })
  model!: string;

  // Individual API keys for each provider (all encrypted)
  @Column({ type: 'text', nullable: true, name: 'openai_api_key' })
  openaiApiKey?: string;

  @Column({ type: 'text', nullable: true, name: 'anthropic_api_key' })
  anthropicApiKey?: string;

  @Column({ type: 'text', nullable: true, name: 'gemini_api_key' })
  geminiApiKey?: string;

  @Column({ type: 'text', nullable: true, name: 'xai_api_key' })
  xaiApiKey?: string;

  @Column({ type: 'text', nullable: true, name: 'deepseek_api_key' })
  deepseekApiKey?: string;

  @Column({ type: 'text', nullable: true, name: 'zai_api_key' })
  zaiApiKey?: string;

  @Column({ type: 'boolean', name: 'use_default_key', default: true })
  useDefaultKey!: boolean;

  @Column({ 
    type: 'text', 
    name: 'system_prompt',
    default: 'You are a helpful email assistant that creates concise, professional summaries and draft responses.'
  })
  systemPrompt!: string;

  @Column({ 
    type: 'text', 
    name: 'user_message_template',
    default: 'Summarize this email concisely:\n\nFrom: {sender}\nSubject: {subject}\n\nContent:\n{email_content}'
  })
  userMessageTemplate!: string;

  @Column({ type: 'text', name: 'refined_system_prompt', nullable: true })
  refinedSystemPrompt?: string;

  @Column({ type: 'text', name: 'refined_user_template', nullable: true })
  refinedUserTemplate?: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0.7 })
  temperature!: number;

  @Column({ type: 'integer', name: 'max_tokens', default: 500 })
  maxTokens!: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, name: 'top_p', default: 1.0 })
  topP!: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, name: 'frequency_penalty', default: 0.0 })
  frequencyPenalty!: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, name: 'presence_penalty', default: 0.0 })
  presencePenalty!: number;

  @Column({ type: 'text', name: 'stop_sequences', nullable: true })
  stopSequences?: string;

  @Column({ type: 'varchar', name: 'summary_length', default: 'medium' })
  summaryLength!: string; // 'short', 'medium', 'long'

  @Column({ 
    type: 'text', 
    name: 'summary_template',
    default: 'Subject: {subject}\nFrom: {sender}\n\nSummary:\n{ai_summary}\n\nKey Points:\n{key_points}'
  })
  summaryTemplate!: string;

  @Column({ 
    type: 'text', 
    name: 'reply_template',
    default: 'Hi {sender_name},\n\nThank you for your email regarding "{subject}".\n\n{ai_response}\n\nBest regards,\n{user_name}'
  })
  replyTemplate!: string;

  @Column({ 
    type: 'text', 
    name: 'notification_template',
    default: '📧 New Email from {sender}\n\nSubject: {subject}\n\n{ai_summary}'
  })
  notificationTemplate!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
