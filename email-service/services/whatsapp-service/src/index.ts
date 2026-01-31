// @ts-nocheck
import express from 'express';
import axios from 'axios';
import { DatabaseConnection, AppDataSource } from './database/connection';
import { RedisClient } from './utils/redis';
import { RabbitMQConnection } from './utils/rabbitmq';
import { logger } from './utils/logger';
import { config } from './config';
import { WhatsAppConfig } from './entities/WhatsAppConfig';
import { Notification, NotificationStatus } from './entities/Notification';
import { EmailLog } from './entities/EmailLog';
import { decrypt } from './utils/encryption';

class WhatsAppService {
  private app: express.Application;

  constructor() {
    this.app = express();
    this.app.use(express.json());
  }

  async start(): Promise<void> {
    try {
      logger.info('Starting WhatsApp Service...');

      // Initialize connections
      await DatabaseConnection.initialize();
      await RedisClient.connect();
      await RabbitMQConnection.connect();

      // Setup webhook endpoint
      this.setupWebhook();

      // Start consuming notification queue
      await this.startConsumer();

      // Start HTTP server
      this.app.listen(config.port, () => {
        logger.info(`WhatsApp Service running on port ${config.port}`);
      });

      logger.info('✅ WhatsApp Service started successfully');
    } catch (error) {
      logger.error('Failed to start WhatsApp Service:', error);
      process.exit(1);
    }
  }

  private setupWebhook(): void {
    // Webhook verification
    this.app.get('/webhook', (req, res) => {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      if (mode === 'subscribe' && token === config.whatsapp.webhookVerifyToken) {
        logger.info('Webhook verified');
        res.status(200).send(challenge);
      } else {
        res.sendStatus(403);
      }
    });

    // Webhook events
    this.app.post('/webhook', async (req, res) => {
      try {
        const body = req.body;

        if (body.object === 'whatsapp_business_account') {
          for (const entry of body.entry) {
            for (const change of entry.changes) {
              if (change.value.messages) {
                await this.handleIncomingMessage(change.value.messages[0]);
              }
              if (change.value.statuses) {
                await this.handleMessageStatus(change.value.statuses[0]);
              }
            }
          }
        }

        res.sendStatus(200);
      } catch (error) {
        logger.error('Error processing webhook:', error);
        res.sendStatus(500);
      }
    });

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'OK', service: 'whatsapp' });
    });
  }

  private async startConsumer(): Promise<void> {
    await RabbitMQConnection.consume(
      config.rabbitmq.queues.whatsapp,
      async (message: any) => {
        // Handle both message formats:
        // Format 1 (old): { type: 'send_notification', emailId, userId, from, subject, summary, priority }
        // Format 2 (new): { userId, emailLogId, message, whatsappConfigId }
        if (message.type === 'send_notification' || message.emailId || message.emailLogId) {
          await this.sendEmailNotification(message);
        } else {
          logger.warn('Unknown message format received:', message);
        }
      }
    );
  }

  private async sendEmailNotification(data: any): Promise<void> {
    try {
      logger.info('Processing WhatsApp notification:', { 
        emailId: data.emailId || data.emailLogId, 
        userId: data.userId,
        hasMessage: !!data.message 
      });

      // Handle both message formats
      const emailId = data.emailId || data.emailLogId;
      const userId = data.userId;
      const from = data.from || '';
      const subject = data.subject || '';
      const summary = data.summary || '';
      const priority = data.priority || 3;
      // Use pre-formatted message if available, otherwise format it locally
      const preFormattedMessage = data.message || null;

      if (!userId) {
        logger.error('Missing userId in notification data');
        return;
      }

      const whatsappConfigRepository = AppDataSource.getRepository(WhatsAppConfig);
      const notificationRepository = AppDataSource.getRepository(Notification);
      const emailRepository = AppDataSource.getRepository(EmailLog);

      // Get WhatsApp config
      const config = await whatsappConfigRepository.findOne({
        where: { userId, isActive: true },
      });

      if (!config) {
        logger.warn(`No active WhatsApp config for user ${userId}`);
        return;
      }

      // Check if paused
      if (config.controls?.paused) {
        if (config.controls.pausedUntil && new Date() < new Date(config.controls.pausedUntil)) {
          logger.info(`WhatsApp notifications paused for user ${userId}`);
          return;
        }
        // Resume if pause expired
        config.controls.paused = false;
        await whatsappConfigRepository.save(config);
      }

      // Check delivery enabled
      if (!config.deliveryEnabled) {
        logger.info(`WhatsApp delivery disabled for user ${userId}`);
        return;
      }

      // Check daily limit
      if (config.messagesSentToday >= config.dailyMessageLimit) {
        logger.warn(`Daily message limit reached for user ${userId}`);
        return;
      }

      // Check quiet hours
      if (await this.isQuietHours(config)) {
        logger.info(`In quiet hours for user ${userId}`);
        return;
      }

      // Format message - use pre-formatted message if available
      const message = preFormattedMessage || this.formatEmailNotification(from, subject, summary, priority);

      // Send WhatsApp message
      const accessToken = decrypt(config.accessToken);
      
      // Format recipient phone number (remove + and any non-numeric chars)
      const recipientPhone = config.recipientPhoneNumber.replace(/[^0-9]/g, '');
      if (!recipientPhone || recipientPhone.length < 10) {
        logger.error(`Invalid recipient phone number for user ${userId}: ${config.recipientPhoneNumber}`);
        return;
      }

      logger.info(`Sending WhatsApp message to ${recipientPhone} via phone ID ${config.phoneNumberId}`);

      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: recipientPhone,
          type: 'text',
          text: { body: message },
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const whatsappMessageId = response.data.messages[0].id;

      // Create notification record
      const notification = notificationRepository.create({
        emailLogId: emailId,
        whatsappConfigId: config.id,
        message,
        status: NotificationStatus.SENT,
        whatsappMessageId,
        sentAt: new Date(),
      });

      await notificationRepository.save(notification);

      // Update config stats
      config.messagesSentToday += 1;
      config.lastMessageSentAt = new Date();
      await whatsappConfigRepository.save(config);

      // Update email status
      await emailRepository.update(emailId, { status: 'sent' });

      logger.info(`WhatsApp notification sent for email ${emailId}`);
    } catch (error: any) {
      logger.error('Error sending WhatsApp notification:', error.response?.data || error);

      // Create failed notification record
      const notificationRepository = AppDataSource.getRepository(Notification);
      try {
        const notification = notificationRepository.create({
          emailLogId: data.emailId || data.emailLogId,
          whatsappConfigId: data.whatsappConfigId || null,
          message: `Failed to send: ${data.subject || 'Unknown'}`,
          status: NotificationStatus.FAILED,
          errorMessage: error.response?.data?.error?.message || error.message,
        });
        await notificationRepository.save(notification);
      } catch (dbError) {
        logger.error('Error saving failed notification:', dbError);
      }
    }
  }

  private formatEmailNotification(
    from: string,
    subject: string,
    summary: string,
    priority: number
  ): string {
    const priorityEmoji = priority === 1 ? '🔴' : priority === 2 ? '🟡' : '⚪';
    const matchResult = from.match(/<(.+?)>/);
    const fromEmail = matchResult ? matchResult[1] : from;

    return `${priorityEmoji} *New Email*

*From:* ${fromEmail}
*Subject:* ${subject}

*Summary:*
${summary}

---
Reply PAUSE to stop notifications
Reply HELP for commands`;
  }

  private async isQuietHours(config: WhatsAppConfig): Promise<boolean> {
    if (!config.controls?.quietHoursStart || !config.controls?.quietHoursEnd) {
      return false;
    }

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    const start = config.controls.quietHoursStart;
    const end = config.controls.quietHoursEnd;

    if (start < end) {
      return currentTime >= start && currentTime < end;
    } else {
      // Quiet hours span midnight
      return currentTime >= start || currentTime < end;
    }
  }

  private async handleIncomingMessage(message: any): Promise<void> {
    try {
      const from = message.from;
      const text = message.text?.body?.toUpperCase().trim();

      logger.info(`Received message from ${from}: ${text}`);

      // Find user by phone number
      const whatsappConfigRepository = AppDataSource.getRepository(WhatsAppConfig);
      const config = await whatsappConfigRepository.findOne({
        where: { recipientPhoneNumber: `+${from}` },
      });

      if (!config) {
        logger.warn(`No config found for phone number ${from}`);
        return;
      }

      // Handle commands
      let responseMessage = '';

      switch (text) {
        case 'PAUSE':
          config.controls = { ...config.controls, paused: true };
          await whatsappConfigRepository.save(config);
          responseMessage = '⏸️ Notifications paused. Reply RESUME to continue.';
          break;

        case 'RESUME':
          config.controls = { ...config.controls, paused: false };
          await whatsappConfigRepository.save(config);
          responseMessage = '▶️ Notifications resumed.';
          break;

        case 'HELP':
          responseMessage = `📋 *Available Commands:*

PAUSE - Stop notifications
RESUME - Resume notifications
SUMMARY - Get latest summaries
STATUS - Check your settings
HELP - Show this message`;
          break;

        case 'STATUS':
          responseMessage = `⚙️ *Your Settings:*

Notifications: ${config.deliveryEnabled ? 'Enabled' : 'Disabled'}
Status: ${config.controls?.paused ? 'Paused' : 'Active'}
Messages Today: ${config.messagesSentToday}/${config.dailyMessageLimit}`;
          break;

        default:
          responseMessage = '❓ Unknown command. Reply HELP for available commands.';
      }

      // Send response
      if (responseMessage) {
        const accessToken = decrypt(config.accessToken);
        
        await axios.post(
          `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
          {
            messaging_product: 'whatsapp',
            to: from,
            type: 'text',
            text: { body: responseMessage },
          },
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          }
        );
      }
    } catch (error) {
      logger.error('Error handling incoming message:', error);
    }
  }

  private async handleMessageStatus(status: any): Promise<void> {
    try {
      const messageId = status.id;
      const statusValue = status.status;

      const notificationRepository = AppDataSource.getRepository(Notification);
      const notification = await notificationRepository.findOne({
        where: { whatsappMessageId: messageId },
      });

      if (!notification) {
        return;
      }

      switch (statusValue) {
        case 'delivered':
          notification.status = NotificationStatus.DELIVERED;
          notification.deliveredAt = new Date();
          break;
        case 'read':
          notification.status = NotificationStatus.READ;
          notification.readAt = new Date();
          break;
        case 'failed':
          notification.status = NotificationStatus.FAILED;
          notification.errorMessage = status.errors?.[0]?.message || 'Unknown error';
          break;
      }

      await notificationRepository.save(notification);
      logger.info(`Message status updated: ${messageId} -> ${statusValue}`);
    } catch (error) {
      logger.error('Error handling message status:', error);
    }
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down WhatsApp Service...');
    await DatabaseConnection.close();
    await RedisClient.disconnect();
    await RabbitMQConnection.close();
    process.exit(0);
  }
}

const service = new WhatsAppService();
service.start();

process.on('SIGTERM', () => service.shutdown());
process.on('SIGINT', () => service.shutdown());

export default service;
