import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import { Telegraf } from 'telegraf';
import amqp from 'amqplib';
import { createClient } from 'redis';
import winston from 'winston';
import crypto from 'crypto-js';
import { DataSource } from 'typeorm';

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'telegram-service.log' }),
  ],
});

// Database connection
const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'email_whatsapp_service',
  synchronize: false,
  logging: false,
  entities: [],
});

// Redis client
const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

// RabbitMQ connection
let rabbitChannel: amqp.Channel;

// Active bot instances (userId -> bot instance)
const activeBots = new Map<string, Telegraf>();

// Encryption helper
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-secret-key-change-this';

function decrypt(encrypted: string): string {
  const bytes = crypto.AES.decrypt(encrypted, ENCRYPTION_KEY);
  return bytes.toString(crypto.enc.Utf8);
}

interface TelegramNotification {
  userId: string;
  emailLogId: string;
  message: string;
  telegramConfigId: string;
}

interface TelegramConfig {
  id: string;
  user_id: string;
  bot_token: string;
  chat_id: string;
  is_enabled: boolean;
  is_paused: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  daily_message_limit: number;
  messages_sent_today: number;
  last_reset_date: string;
}

// Initialize or get bot instance
function getBotInstance(userId: string, botToken: string): Telegraf {
  if (!activeBots.has(userId)) {
    const decryptedToken = decrypt(botToken);
    const bot = new Telegraf(decryptedToken);
    
    // Set up command handlers
    bot.command('pause', async (ctx) => {
      await handleCommand(userId, ctx.chat.id.toString(), 'PAUSE', ctx);
    });

    bot.command('resume', async (ctx) => {
      await handleCommand(userId, ctx.chat.id.toString(), 'RESUME', ctx);
    });

    bot.command('help', async (ctx) => {
      await handleCommand(userId, ctx.chat.id.toString(), 'HELP', ctx);
    });

    bot.command('status', async (ctx) => {
      await handleCommand(userId, ctx.chat.id.toString(), 'STATUS', ctx);
    });

    bot.launch();
    activeBots.set(userId, bot);
    logger.info(`Initialized Telegram bot for user ${userId}`);
  }

  return activeBots.get(userId)!;
}

// Handle incoming commands
async function handleCommand(userId: string, chatId: string, command: string, ctx?: any): Promise<void> {
  try {
    const configResult = await AppDataSource.query(
      'SELECT * FROM telegram_configs WHERE user_id = $1 AND chat_id = $2',
      [userId, chatId]
    );

    if (!configResult || configResult.length === 0) {
      logger.warn(`No Telegram config found for user ${userId}`);
      return;
    }

    const config: TelegramConfig = configResult[0];
    let responseMessage = '';

    switch (command) {
      case 'PAUSE':
        await AppDataSource.query(
          'UPDATE telegram_configs SET is_paused = true WHERE user_id = $1',
          [userId]
        );
        responseMessage = '⏸️ Notifications paused. Send /resume to resume.';
        break;

      case 'RESUME':
        await AppDataSource.query(
          'UPDATE telegram_configs SET is_paused = false WHERE user_id = $1',
          [userId]
        );
        responseMessage = '▶️ Notifications resumed.';
        break;

      case 'STATUS':
        const status = config.is_paused ? 'Paused' : 'Active';
        const dailyCount = config.messages_sent_today;
        const limit = config.daily_message_limit;
        responseMessage = `📊 *Status Report*\n\nNotifications: ${status}\nMessages today: ${dailyCount}/${limit}\nQuiet hours: ${config.quiet_hours_start || 'Not set'} - ${config.quiet_hours_end || 'Not set'}`;
        break;

      case 'HELP':
        responseMessage = `🤖 *Email Summary Bot*\n\nAvailable commands:\n/pause - Pause notifications\n/resume - Resume notifications\n/status - Check status\n/help - Show this help`;
        break;
    }

    if (responseMessage && ctx) {
      await ctx.reply(responseMessage, { parse_mode: 'Markdown' });
    }
  } catch (error) {
    logger.error('Error handling command:', error);
  }
}

// Check if current time is within quiet hours
function isQuietHours(quietStart: string | null, quietEnd: string | null): boolean {
  if (!quietStart || !quietEnd) return false;

  try {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinute;

    const [startHour, startMinute] = quietStart.split(':').map(Number);
    const [endHour, endMinute] = quietEnd.split(':').map(Number);

    const startTime = startHour * 60 + startMinute;
    const endTime = endHour * 60 + endMinute;

    if (startTime <= endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      return currentTime >= startTime || currentTime <= endTime;
    }
  } catch (error) {
    logger.error('Error checking quiet hours:', error);
    return false;
  }
}

// Reset daily message counter if needed
async function resetDailyCounterIfNeeded(config: TelegramConfig): Promise<TelegramConfig> {
  const today = new Date().toISOString().split('T')[0];
  if (config.last_reset_date !== today) {
    await AppDataSource.query(
      'UPDATE telegram_configs SET messages_sent_today = 0, last_reset_date = $1 WHERE id = $2',
      [today, config.id]
    );
    config.messages_sent_today = 0;
    config.last_reset_date = today;
  }
  return config;
}

// Send email notification via Telegram
async function sendEmailNotification(notification: TelegramNotification): Promise<void> {
  try {
    logger.info(`Processing Telegram notification for user ${notification.userId}`);

    // Get Telegram config
    const configResult = await AppDataSource.query(
      'SELECT * FROM telegram_configs WHERE id = $1 AND user_id = $2',
      [notification.telegramConfigId, notification.userId]
    );

    if (!configResult || configResult.length === 0) {
      throw new Error('Telegram config not found');
    }

    let config: TelegramConfig = configResult[0];

    // Check if enabled
    if (!config.is_enabled) {
      logger.info('Telegram notifications disabled for this user');
      await updateNotificationStatus(notification.emailLogId, 'telegram', 'failed', 'Notifications disabled');
      return;
    }

    // Check if paused
    if (config.is_paused) {
      logger.info('Telegram notifications paused for this user');
      await updateNotificationStatus(notification.emailLogId, 'telegram', 'failed', 'Notifications paused');
      return;
    }

    // Check quiet hours
    if (isQuietHours(config.quiet_hours_start, config.quiet_hours_end)) {
      logger.info('Currently in quiet hours, skipping notification');
      await updateNotificationStatus(notification.emailLogId, 'telegram', 'failed', 'Quiet hours');
      return;
    }

    // Reset daily counter if needed
    config = await resetDailyCounterIfNeeded(config);

    // Check daily limit
    if (config.messages_sent_today >= config.daily_message_limit) {
      logger.info('Daily message limit reached');
      await updateNotificationStatus(notification.emailLogId, 'telegram', 'failed', 'Daily limit reached');
      return;
    }

    // Get or create bot instance
    const bot = getBotInstance(notification.userId, config.bot_token);

    // Send message
    const sentMessage = await bot.telegram.sendMessage(config.chat_id, notification.message, {
      parse_mode: 'Markdown',
    });

    // Update counters
    await AppDataSource.query(
      'UPDATE telegram_configs SET messages_sent_today = messages_sent_today + 1 WHERE id = $1',
      [config.id]
    );

    // Update notification status
    await updateNotificationStatus(
      notification.emailLogId,
      'telegram',
      'sent',
      null,
      sentMessage.message_id.toString()
    );

    logger.info(`Telegram notification sent successfully: ${sentMessage.message_id}`);
  } catch (error: any) {
    logger.error('Error sending Telegram notification:', error);
    await updateNotificationStatus(
      notification.emailLogId,
      'telegram',
      'failed',
      error.message
    );
  }
}

// Update notification status in database
async function updateNotificationStatus(
  emailLogId: string,
  channel: string,
  status: string,
  errorMessage: string | null = null,
  messageId: string | null = null
): Promise<void> {
  try {
    const updates: string[] = ['status = $1'];
    const values: any[] = [status];
    let paramCount = 2;

    if (status === 'sent') {
      updates.push(`sent_at = CURRENT_TIMESTAMP`);
    }

    if (errorMessage) {
      updates.push(`error_message = $${paramCount}`);
      values.push(errorMessage);
      paramCount++;
    }

    if (messageId) {
      updates.push(`whatsapp_message_id = $${paramCount}`);
      values.push(messageId);
      paramCount++;
    }

    values.push(emailLogId, channel);

    const query = `
      UPDATE notifications 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE email_log_id = $${paramCount} AND channel = $${paramCount + 1}
    `;

    await AppDataSource.query(query, values);
  } catch (error) {
    logger.error('Error updating notification status:', error);
  }
}

// Process messages from RabbitMQ
async function startMessageConsumer(): Promise<void> {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://admin:admin@localhost:5672');
    rabbitChannel = await connection.createChannel();

    const queue = 'telegram-notifications';
    await rabbitChannel.assertQueue(queue, { durable: true });
    rabbitChannel.prefetch(1);

    logger.info(`Waiting for messages in queue: ${queue}`);

    rabbitChannel.consume(queue, async (msg) => {
      if (msg) {
        try {
          const notification: TelegramNotification = JSON.parse(msg.content.toString());
          await sendEmailNotification(notification);
          rabbitChannel.ack(msg);
        } catch (error) {
          logger.error('Error processing message:', error);
          rabbitChannel.nack(msg, false, true);
        }
      }
    });
  } catch (error) {
    logger.error('Error starting message consumer:', error);
    setTimeout(startMessageConsumer, 5000);
  }
}

// Initialize service
async function initialize(): Promise<void> {
  try {
    // Connect to database
    await AppDataSource.initialize();
    logger.info('Database connected');

    // Connect to Redis
    await redisClient.connect();
    logger.info('Redis connected');

    // Start RabbitMQ consumer
    await startMessageConsumer();

    logger.info('Telegram service initialized successfully');
  } catch (error) {
    logger.error('Error initializing service:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  
  // Stop all bot instances
  for (const [userId, bot] of activeBots) {
    bot.stop();
    logger.info(`Stopped bot for user ${userId}`);
  }
  
  if (rabbitChannel) await rabbitChannel.close();
  await redisClient.quit();
  await AppDataSource.destroy();
  process.exit(0);
});

// Start service
initialize();
