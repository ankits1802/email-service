-- Migration: Add account settings to email_accounts table
-- Date: 2026-01-31

-- Add settings column as JSONB to store account-specific settings
ALTER TABLE email_accounts 
ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{
  "markAsRead": false,
  "priorityOnly": false,
  "includeAttachments": true,
  "composeReply": false,
  "replyAction": "none",
  "autoReplyDelay": 5,
  "summaryFormat": "brief"
}'::jsonb;

-- Add index for faster settings queries
CREATE INDEX IF NOT EXISTS idx_email_accounts_settings ON email_accounts USING gin(settings);

-- Verify migration
DO $$
BEGIN
  RAISE NOTICE 'Migration 005: Added settings JSONB column to email_accounts table';
END $$;
