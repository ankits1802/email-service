-- Migration script to add AI configurations, notification preferences, and Telegram support
-- Run this after 001_schema.sql

-- AI Configuration table
CREATE TABLE IF NOT EXISTS ai_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) DEFAULT 'openai', -- 'openai', 'anthropic', or 'gemini'
    model VARCHAR(100) DEFAULT 'gpt-4-turbo-preview',
    api_key TEXT, -- Encrypted user-specific key (optional)
    use_default_key BOOLEAN DEFAULT true,
    system_prompt TEXT DEFAULT 'You are a helpful email assistant that creates concise, professional summaries and draft responses.',
    user_message_template TEXT DEFAULT 'Summarize this email concisely: {email_content}',
    refined_system_prompt TEXT, -- AI-refined version
    refined_user_template TEXT, -- AI-refined version
    temperature DECIMAL(3,2) DEFAULT 0.7,
    max_tokens INTEGER DEFAULT 500,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_configs_user ON ai_configs(user_id);

-- Notification Preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notify_on_priority_only BOOLEAN DEFAULT false,
    notify_on_whitelist_only BOOLEAN DEFAULT false,
    notify_on_keywords TEXT[], -- Array of keywords to trigger notifications
    exclude_keywords TEXT[], -- Array of keywords to exclude from notifications
    min_importance_score INTEGER DEFAULT 0, -- 0-10 scale
    notification_template TEXT DEFAULT '📧 *New Email*

From: {sender}
Subject: {subject}

Summary:
{summary}

Priority: {priority}',
    include_draft_response BOOLEAN DEFAULT true,
    custom_fields JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_prefs_user ON notification_preferences(user_id);

-- Telegram Configuration table
CREATE TABLE IF NOT EXISTS telegram_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bot_token TEXT NOT NULL, -- Encrypted
    chat_id VARCHAR(255) NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    is_paused BOOLEAN DEFAULT false,
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    daily_message_limit INTEGER DEFAULT 100,
    messages_sent_today INTEGER DEFAULT 0,
    last_reset_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_telegram_configs_user ON telegram_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_telegram_configs_enabled ON telegram_configs(is_enabled);

-- Add channel support to notifications table
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS channel VARCHAR(20) DEFAULT 'whatsapp';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS telegram_config_id UUID REFERENCES telegram_configs(id) ON DELETE CASCADE;
ALTER TABLE notifications ALTER COLUMN whatsapp_config_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_channel ON notifications(channel);
CREATE INDEX IF NOT EXISTS idx_notifications_telegram_config ON notifications(telegram_config_id);

-- Create triggers for new tables
CREATE TRIGGER update_ai_configs_updated_at BEFORE UPDATE ON ai_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_preferences_updated_at BEFORE UPDATE ON notification_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_telegram_configs_updated_at BEFORE UPDATE ON telegram_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add quiet hours to WhatsApp configs
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS quiet_hours_start TIME;
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS quiet_hours_end TIME;
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS is_paused BOOLEAN DEFAULT false;
