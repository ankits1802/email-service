// @ts-nocheck
import express from 'express';
import { AppDataSource } from '../database';
import { TelegramConfig } from '../entities/TelegramConfig';
import { auth } from '../middleware/auth';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import axios from 'axios';

const router = express.Router();

// Get Telegram configuration
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.json(null);
    }

    // Don't send bot token to client, use consistent placeholder
    const response = {
      id: config.id,
      botToken: config.botToken ? '***hidden***' : null,
      chatId: config.chatId,
      isEnabled: config.isEnabled,
      isPaused: config.isPaused,
      quietHoursStart: config.quietHoursStart,
      quietHoursEnd: config.quietHoursEnd,
      dailyMessageLimit: config.dailyMessageLimit,
      messagesSentToday: config.messagesSentToday,
    };

    res.json(response);
  } catch (error) {
    logger.error('Error fetching Telegram config:', error);
    res.status(500).json({ error: 'Failed to fetch Telegram configuration' });
  }
});

// Create/Update Telegram configuration
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const {
      botToken,
      chatId,
      isEnabled,
      quietHoursStart,
      quietHoursEnd,
      dailyMessageLimit,
    } = req.body;

    if (!botToken && !chatId) {
      return res.status(400).json({ error: 'botToken and chatId are required' });
    }

    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    let config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      config = telegramConfigRepository.create({
        userId,
        botToken: encrypt(botToken),
        chatId,
        isEnabled: isEnabled !== undefined ? isEnabled : true,
        isPaused: false,
        quietHoursStart: quietHoursStart || null,
        quietHoursEnd: quietHoursEnd || null,
        dailyMessageLimit: dailyMessageLimit || 100,
        messagesSentToday: 0,
      });
    } else {
      if (botToken && botToken !== '***hidden***') config.botToken = encrypt(botToken);
      if (chatId) config.chatId = chatId;
      if (typeof isEnabled === 'boolean') config.isEnabled = isEnabled;
      if (quietHoursStart !== undefined) config.quietHoursStart = quietHoursStart;
      if (quietHoursEnd !== undefined) config.quietHoursEnd = quietHoursEnd;
      if (typeof dailyMessageLimit === 'number') config.dailyMessageLimit = dailyMessageLimit;
    }

    await telegramConfigRepository.save(config);

    const response = {
      ...config,
      botToken: '***hidden***',
    };

    res.json({ message: 'Telegram configuration saved successfully', config: response });
  } catch (error) {
    logger.error('Error saving Telegram config:', error);
    res.status(500).json({ error: 'Failed to save Telegram configuration' });
  }
});

// Update Telegram configuration (partial update)
router.put('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const updates = req.body;

    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    // Update only provided fields
    if (updates.botToken && updates.botToken !== '***hidden***') {
      config.botToken = encrypt(updates.botToken);
    }
    if (updates.chatId) config.chatId = updates.chatId;
    if (typeof updates.isEnabled === 'boolean') config.isEnabled = updates.isEnabled;
    if (typeof updates.isPaused === 'boolean') config.isPaused = updates.isPaused;
    if (updates.quietHoursStart !== undefined) config.quietHoursStart = updates.quietHoursStart;
    if (updates.quietHoursEnd !== undefined) config.quietHoursEnd = updates.quietHoursEnd;
    if (typeof updates.dailyMessageLimit === 'number') config.dailyMessageLimit = updates.dailyMessageLimit;

    await telegramConfigRepository.save(config);

    const response = {
      ...config,
      botToken: '***hidden***',
    };

    res.json({ message: 'Telegram configuration updated successfully', config: response });
  } catch (error) {
    logger.error('Error updating Telegram config:', error);
    res.status(500).json({ error: 'Failed to update Telegram configuration' });
  }
});

// Delete Telegram configuration
router.delete('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    await telegramConfigRepository.remove(config);

    res.json({ message: 'Telegram configuration deleted successfully' });
  } catch (error) {
    logger.error('Error deleting Telegram config:', error);
    res.status(500).json({ error: 'Failed to delete Telegram configuration' });
  }
});

// Pause/Resume notifications
router.post('/pause', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    config.isPaused = true;
    await telegramConfigRepository.save(config);

    res.json({ message: 'Telegram notifications paused' });
  } catch (error) {
    logger.error('Error pausing Telegram notifications:', error);
    res.status(500).json({ error: 'Failed to pause notifications' });
  }
});

router.post('/resume', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    config.isPaused = false;
    await telegramConfigRepository.save(config);

    res.json({ message: 'Telegram notifications resumed' });
  } catch (error) {
    logger.error('Error resuming Telegram notifications:', error);
    res.status(500).json({ error: 'Failed to resume notifications' });
  }
});

// Test Telegram configuration
router.post('/test', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    if (!config.botToken || !config.chatId) {
      return res.status(400).json({ error: 'Telegram bot token or chat ID not configured' });
    }

    // Decrypt the bot token
    const botToken = decrypt(config.botToken);
    const chatId = config.chatId;

    // Send actual test message via Telegram Bot API
    const message = `🧪 *Test Message from EmailFlow*\n\n✅ Your Telegram integration is working correctly!\n\n📧 You will receive email summaries here.\n\n_Sent at: ${new Date().toLocaleString()}_`;

    const response = await axios.post(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000,
      }
    );

    if (response.data.ok) {
      logger.info(`Test message sent to Telegram for user ${userId}`);
      res.json({ 
        message: 'Test message sent successfully to Telegram',
        messageId: response.data.result.message_id,
      });
    } else {
      throw new Error(response.data.description || 'Failed to send message');
    }
  } catch (error: any) {
    logger.error('Error testing Telegram config:', error);
    
    // Handle specific Telegram API errors
    if (error.response?.data?.description) {
      return res.status(400).json({ error: error.response.data.description });
    }
    
    res.status(500).json({ error: error.message || 'Failed to send test message' });
  }
});

// Get statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'Telegram configuration not found' });
    }

    // Get notification count
    const [notificationCount] = await AppDataSource.query(
      `SELECT COUNT(*) as count FROM notifications 
       WHERE user_id = $1 AND channel = 'telegram' AND status = 'sent'`,
      [userId]
    );

    const stats = {
      messagesToday: config.messagesSentToday,
      dailyLimit: config.dailyMessageLimit,
      totalSent: parseInt(notificationCount.count),
      isPaused: config.isPaused,
      isEnabled: config.isEnabled,
    };

    res.json(stats);
  } catch (error) {
    logger.error('Error fetching Telegram stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get status (for dashboard)
router.get('/status', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const telegramConfigRepository = AppDataSource.getRepository(TelegramConfig);

    const config = await telegramConfigRepository.findOne({ where: { userId, isEnabled: true } });

    res.json({
      configured: !!config,
      connected: config?.isEnabled && !config?.isPaused && !!config?.botToken && !!config?.chatId,
      isPaused: config?.isPaused || false,
    });
  } catch (error) {
    logger.error('Error fetching Telegram status:', error);
    res.json({ configured: false, connected: false, isPaused: false });
  }
});

export default router;
