import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root (handles cases where cwd is a service folder)
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  // Server
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  
  // Database
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'email_whatsapp_service',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || '',
  },

  // RabbitMQ
  rabbitmq: {
    url: process.env.RABBITMQ_URL || 'amqp://admin:admin@localhost:5672',
    queues: {
      email: process.env.RABBITMQ_QUEUE_EMAIL || 'email-processing',
      whatsapp: process.env.RABBITMQ_QUEUE_WHATSAPP || 'whatsapp-notifications',
      telegram: process.env.RABBITMQ_QUEUE_TELEGRAM || 'telegram-notifications',
      summarization: process.env.RABBITMQ_QUEUE_SUMMARIZATION || 'ai-summarization',
      emailSync: process.env.RABBITMQ_QUEUE_EMAIL_SYNC || 'email-sync',
    },
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // Google OAuth
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/google/callback',
  },

  // Microsoft OAuth (Outlook)
  microsoft: {
    clientId: process.env.MICROSOFT_CLIENT_ID || '',
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET || '',
    redirectUri: process.env.MICROSOFT_REDIRECT_URI || 'http://localhost:3001/api/auth/outlook/callback',
    tenantId: process.env.MICROSOFT_TENANT_ID || 'common',
  },

  // URLs
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  backendUrl: process.env.BACKEND_URL || 'http://localhost:3000',

  // Encryption
  encryptionKey: process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key',

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
};
