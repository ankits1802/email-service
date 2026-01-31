@echo off
echo Running database migration...
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_draft_id VARCHAR(255);"
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent BOOLEAN DEFAULT false;"
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE email_logs ADD COLUMN IF NOT EXISTS gmail_reply_sent_at TIMESTAMP;"
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS save_draft_to_email BOOLEAN DEFAULT true;"
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_enabled BOOLEAN DEFAULT false;"
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS auto_reply_delay_minutes INTEGER DEFAULT 0;"
echo Migration completed!
pause
