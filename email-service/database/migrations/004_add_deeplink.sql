-- Add deeplink column to email_logs for direct email access
ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS deeplink VARCHAR(500);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_email_logs_deeplink ON email_logs(deeplink);

-- Comment to explain the column
COMMENT ON COLUMN email_logs.deeplink IS 'Direct link to the email in the provider (Gmail, Outlook, etc.)';
