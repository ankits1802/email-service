import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMultipleAIProviderKeys1737772800000 implements MigrationInterface {
  name = 'AddMultipleAIProviderKeys1737772800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Ensure pgcrypto extension exists for gen_random_uuid()
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    // Check if ai_configs table exists, if not create it
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ai_configs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" character varying NOT NULL,
        "provider" character varying NOT NULL DEFAULT 'openai',
        "model" character varying NOT NULL DEFAULT 'gpt-4-turbo-preview',
        "use_default_key" boolean NOT NULL DEFAULT true,
        "system_prompt" text NOT NULL DEFAULT 'You are a helpful email assistant that creates concise, professional summaries and draft responses.',
        "user_message_template" text NOT NULL DEFAULT 'Summarize this email concisely: {email_content}',
        "refined_system_prompt" text,
        "refined_user_template" text,
        "temperature" numeric(3,2) NOT NULL DEFAULT 0.7,
        "max_tokens" integer NOT NULL DEFAULT 500,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_configs" PRIMARY KEY ("id")
      )
    `);

    // Add new API key columns for different providers
    await queryRunner.query(`
      ALTER TABLE "ai_configs" 
      ADD COLUMN IF NOT EXISTS "openai_api_key" text,
      ADD COLUMN IF NOT EXISTS "anthropic_api_key" text,
      ADD COLUMN IF NOT EXISTS "gemini_api_key" text,
      ADD COLUMN IF NOT EXISTS "xai_api_key" text,
      ADD COLUMN IF NOT EXISTS "deepseek_api_key" text,
      ADD COLUMN IF NOT EXISTS "zai_api_key" text
    `);

    // Check if apiKey column exists before migrating data
    const hasApiKeyColumn = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='ai_configs' AND column_name='api_key'
    `);

    if (hasApiKeyColumn && hasApiKeyColumn.length > 0) {
      // Migrate existing apiKey data to openai_api_key if it exists
      await queryRunner.query(`
        UPDATE "ai_configs" 
        SET "openai_api_key" = "api_key" 
        WHERE "api_key" IS NOT NULL AND provider = 'openai'
      `);

      await queryRunner.query(`
        UPDATE "ai_configs" 
        SET "anthropic_api_key" = "api_key" 
        WHERE "api_key" IS NOT NULL AND provider = 'anthropic'
      `);

      // Drop old apiKey column
      await queryRunner.query(`
        ALTER TABLE "ai_configs" DROP COLUMN IF EXISTS "api_key"
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restore apiKey column
    await queryRunner.query(`
      ALTER TABLE "ai_configs" ADD COLUMN "apiKey" text
    `);

    // Migrate back based on current provider
    await queryRunner.query(`
      UPDATE "ai_configs" 
      SET "apiKey" = "openai_api_key" 
      WHERE "openai_api_key" IS NOT NULL AND provider = 'openai'
    `);

    await queryRunner.query(`
      UPDATE "ai_configs" 
      SET "apiKey" = "anthropic_api_key" 
      WHERE "anthropic_api_key" IS NOT NULL AND provider = 'anthropic'
    `);

    // Drop new columns
    await queryRunner.query(`
      ALTER TABLE "ai_configs" 
      DROP COLUMN IF EXISTS "openai_api_key",
      DROP COLUMN IF EXISTS "anthropic_api_key",
      DROP COLUMN IF EXISTS "gemini_api_key",
      DROP COLUMN IF EXISTS "xai_api_key",
      DROP COLUMN IF EXISTS "deepseek_api_key",
      DROP COLUMN IF EXISTS "zai_api_key"
    `);
  }
}
