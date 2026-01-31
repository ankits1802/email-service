-- Migration: Fix profile_picture column type
-- Description: Change profile_picture from VARCHAR(500) to TEXT to accommodate long Google profile URLs
-- Date: 2026-01-30

-- Up Migration
ALTER TABLE users ALTER COLUMN profile_picture TYPE TEXT;

-- Down Migration (for rollback if needed)
-- ALTER TABLE users ALTER COLUMN profile_picture TYPE VARCHAR(500);
