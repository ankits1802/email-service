-- Migration: Add Gmail draft saving and auto-reply settings to notification_preferences
-- Date: 2026-01-31

-- Add columns for Gmail draft saving and auto-reply functionality
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS save_draft_to_email BOOLEAN DEFAULT false;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_enabled BOOLEAN DEFAULT false;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_delay_minutes INTEGER DEFAULT 0;

-- Add column to email_logs to track if draft was saved or reply was sent
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_draft_id VARCHAR(255);
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent BOOLEAN DEFAULT false;
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent_at TIMESTAMP;

-- Add index for tracking replies
CREATE INDEX IF NOT EXISTS idx_email_logs_gmail_reply ON email_logs(gmail_reply_sent);

COMMENT ON COLUMN notification_preferences.save_draft_to_email IS 'When enabled, saves AI-generated draft response to Gmail as a draft in the same thread';
COMMENT ON COLUMN notification_preferences.auto_reply_enabled IS 'When enabled, automatically sends the AI-generated response instead of saving as draft';
COMMENT ON COLUMN notification_preferences.auto_reply_delay_minutes IS 'Delay in minutes before auto-sending reply (0 = immediate)';
COMMENT ON COLUMN email_logs.gmail_draft_id IS 'The Gmail draft ID if draft was saved to Gmail';
COMMENT ON COLUMN email_logs.gmail_reply_sent IS 'Whether an auto-reply was sent for this email';
COMMENT ON COLUMN email_logs.gmail_reply_sent_at IS 'Timestamp when auto-reply was sent';
