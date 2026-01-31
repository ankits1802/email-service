-- Migration: Add additional fields to ai_configs table
-- This adds hyperparameters and template customization fields

-- Add new hyperparameter columns
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS top_p DECIMAL(3,2) DEFAULT 1.0;
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS frequency_penalty DECIMAL(3,2) DEFAULT 0.0;
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS presence_penalty DECIMAL(3,2) DEFAULT 0.0;
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS stop_sequences TEXT;

-- Add template customization columns
ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS summary_template TEXT DEFAULT 'Subject: {subject}
From: {sender}

Summary:
{ai_summary}

Key Points:
{key_points}';

ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS reply_template TEXT DEFAULT 'Hi {sender_name},

Thank you for your email regarding "{subject}".

{ai_response}

Best regards,
{user_name}';

ALTER TABLE ai_configs ADD COLUMN IF NOT EXISTS notification_template TEXT DEFAULT '📧 New Email from {sender}

Subject: {subject}

{ai_summary}';

-- Update user_message_template default to include more variables
UPDATE ai_configs 
SET user_message_template = 'Summarize this email concisely:

From: {sender}
Subject: {subject}

Content:
{email_content}'
WHERE user_message_template = 'Summarize this email concisely: {email_content}';
