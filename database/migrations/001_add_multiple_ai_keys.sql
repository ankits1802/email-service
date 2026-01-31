-- Add new AI provider API key columns
ALTER TABLE ai_configs 
ADD COLUMN IF NOT EXISTS openai_api_key text,
ADD COLUMN IF NOT EXISTS anthropic_api_key text,
ADD COLUMN IF NOT EXISTS gemini_api_key text,
ADD COLUMN IF NOT EXISTS xai_api_key text,
ADD COLUMN IF NOT EXISTS deepseek_api_key text,
ADD COLUMN IF NOT EXISTS zai_api_key text;

-- Migrate existing api_key data to openai_api_key if it exists
UPDATE ai_configs 
SET openai_api_key = api_key 
WHERE api_key IS NOT NULL AND provider = 'openai';

UPDATE ai_configs 
SET anthropic_api_key = api_key 
WHERE api_key IS NOT NULL AND provider = 'anthropic';

-- Drop old api_key column if it exists
ALTER TABLE ai_configs DROP COLUMN IF EXISTS api_key;
