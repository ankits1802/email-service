-- Migration to add Gmail draft/reply columns
-- This enables saving drafts and auto-replies to Gmail in the same email thread

-- Add draft and reply tracking columns to email_logs
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_draft_id VARCHAR(255);
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent BOOLEAN DEFAULT false;
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent_at TIMESTAMP;

-- Add Gmail draft/reply settings to notification_preferences
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS save_draft_to_email BOOLEAN DEFAULT true;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_enabled BOOLEAN DEFAULT false;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_delay_minutes INTEGER DEFAULT 0;

-- Create index for draft tracking
CREATE INDEX IF NOT EXISTS idx_email_logs_gmail_draft ON email_logs(gmail_draft_id) WHERE gmail_draft_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_logs_gmail_reply ON email_logs(gmail_reply_sent) WHERE gmail_reply_sent = true;
