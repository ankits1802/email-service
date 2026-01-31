@echo off
echo Resetting AI configs and updating notification preferences...

REM Reset refined prompts to force regeneration with new settings
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "UPDATE ai_configs SET refined_system_prompt = NULL, refined_user_template = NULL;"

REM Enable save_draft_to_email by default
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "UPDATE notification_preferences SET save_draft_to_email = true WHERE save_draft_to_email IS NULL;"

REM Show current settings
docker exec email-service-postgres psql -U postgres -d email_whatsapp_service -c "SELECT save_draft_to_email, auto_reply_enabled, include_draft_response FROM notification_preferences;"

echo Done!
pause
