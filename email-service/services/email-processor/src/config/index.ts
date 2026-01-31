// @ts-nocheck
import dotenv from 'dotenv';
import path from 'path';

// Load .env from the root of the project BEFORE importing base config
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

import { config as baseConfig } from '../../../api-gateway/src/config';

// Email processor doesn't expose HTTP but uses this config for connections
export const config = {
  ...baseConfig,
  port: parseInt(process.env.EMAIL_PROCESSOR_PORT || '3003', 10),
};
