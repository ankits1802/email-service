// @ts-nocheck
import dotenv from 'dotenv';
import path from 'path';

// Ensure .env is loaded from project root
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

import { config as baseConfig } from '../../../api-gateway/src/config';

// Override port for WhatsApp service
export const config = {
  ...baseConfig,
  port: parseInt(process.env.WHATSAPP_SERVICE_PORT || '3002', 10),
};
