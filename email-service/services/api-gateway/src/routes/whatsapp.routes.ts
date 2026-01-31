// @ts-nocheck
import { Router } from 'express';
import { AppDataSource } from '../database';
import { WhatsAppConfig } from '../entities/WhatsAppConfig';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import axios from 'axios';

const router = Router();

router.use(authenticate);
router.use(apiLimiter);

// @route   GET /api/whatsapp/config
// @desc    Get WhatsApp configuration
// @access  Private
router.get('/config', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      return res.json({
        success: true,
        configured: false,
        message: 'WhatsApp not configured',
      });
    }

    res.json({
      success: true,
      configured: true,
      config: {
        id: config.id,
        accessToken: '********', // Never send actual token
        phoneNumberId: config.phoneNumberId,
        businessAccountId: config.businessAccountId,
        recipientPhoneNumber: config.recipientPhoneNumber,
        isActive: config.isActive,
        deliveryEnabled: config.deliveryEnabled,
        controls: config.controls,
        messagesSentToday: config.messagesSentToday,
        dailyMessageLimit: config.dailyMessageLimit,
        lastMessageSentAt: config.lastMessageSentAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/whatsapp/config
// @desc    Create/Update WhatsApp configuration
// @access  Private
router.post('/config', validators.createWhatsAppConfig, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { accessToken, phoneNumberId, businessAccountId, recipientPhoneNumber } = req.body;
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);

    // Check if config exists
    let config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (config) {
      // Update existing
      config.accessToken = encrypt(accessToken);
      config.phoneNumberId = phoneNumberId;
      config.businessAccountId = businessAccountId;
      config.recipientPhoneNumber = recipientPhoneNumber;
      config.isActive = true;
    } else {
      // Create new
      config = configRepository.create({
        userId: req.userId!,
        accessToken: encrypt(accessToken),
        phoneNumberId,
        businessAccountId,
        recipientPhoneNumber,
      });
    }

    await configRepository.save(config);

    res.json({
      success: true,
      message: 'WhatsApp configuration saved successfully',
      config: {
        id: config.id,
        phoneNumberId: config.phoneNumberId,
        businessAccountId: config.businessAccountId,
        recipientPhoneNumber: config.recipientPhoneNumber,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/whatsapp/config
// @desc    Update WhatsApp configuration
// @access  Private
router.put('/config', validators.updateWhatsAppConfig, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp configuration not found');
    }

    const { accessToken, phoneNumberId, businessAccountId, recipientPhoneNumber, deliveryEnabled, isActive, dailyMessageLimit, controls } = req.body;

    // Only update accessToken if a new one is provided (not placeholder)
    if (accessToken && accessToken !== '********' && accessToken !== '***hidden***') {
      config.accessToken = encrypt(accessToken);
    }
    if (phoneNumberId) config.phoneNumberId = phoneNumberId;
    if (businessAccountId !== undefined) config.businessAccountId = businessAccountId;
    if (recipientPhoneNumber) config.recipientPhoneNumber = recipientPhoneNumber;
    if (deliveryEnabled !== undefined) config.deliveryEnabled = deliveryEnabled;
    if (isActive !== undefined) config.isActive = isActive;
    if (dailyMessageLimit) config.dailyMessageLimit = dailyMessageLimit;
    if (controls) config.controls = { ...config.controls, ...controls };

    await configRepository.save(config);

    res.json({
      success: true,
      message: 'Configuration updated successfully',
      config: {
        id: config.id,
        phoneNumberId: config.phoneNumberId,
        businessAccountId: config.businessAccountId,
        recipientPhoneNumber: config.recipientPhoneNumber,
        isActive: config.isActive,
        deliveryEnabled: config.deliveryEnabled,
        controls: config.controls,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/whatsapp/test
// @desc    Send test WhatsApp message
// @access  Private
router.post('/test', validators.sendTestMessage, async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured. Please save your configuration first.');
    }

    if (!config.accessToken) {
      throw new ApiError(400, 'WhatsApp access token not configured');
    }

    if (!config.phoneNumberId) {
      throw new ApiError(400, 'WhatsApp phone number ID not configured');
    }

    if (!config.recipientPhoneNumber) {
      throw new ApiError(400, 'Recipient phone number not configured');
    }

    const message = req.body.message || '🧪 Test message from EmailFlow AI! Your WhatsApp integration is working correctly.';
    
    // Decrypt access token and validate it
    const accessToken = decrypt(config.accessToken);
    if (!accessToken || accessToken.length < 10) {
      throw new ApiError(400, 'Failed to decrypt access token. Please re-enter your WhatsApp credentials.');
    }

    // Format recipient phone number (remove + and any non-numeric chars)
    const recipientPhone = config.recipientPhoneNumber.replace(/[^0-9]/g, '');
    if (!recipientPhone || recipientPhone.length < 10) {
      throw new ApiError(400, 'Invalid recipient phone number format');
    }

    logger.info(`Sending WhatsApp test message to ${recipientPhone} via phone ID ${config.phoneNumberId}`);

    // Send WhatsApp message via Meta Cloud API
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

    // Check if response contains expected data
    if (!response.data?.messages?.[0]?.id) {
      logger.error('WhatsApp API returned unexpected response:', response.data);
      throw new ApiError(500, 'WhatsApp API returned an unexpected response. Check your configuration.');
    }

    // Update last message sent timestamp
    config.lastMessageSentAt = new Date();
    config.messagesSentToday = (config.messagesSentToday || 0) + 1;
    await configRepository.save(config);

    logger.info(`WhatsApp test message sent successfully. Message ID: ${response.data.messages[0].id}`);

    res.json({
      success: true,
      message: 'Test message sent successfully',
      messageId: response.data.messages[0].id,
    });
  } catch (error: any) {
    logger.error('WhatsApp test error:', error.response?.data || error.message);
    if (error.response?.data?.error) {
      const metaError = error.response.data.error;
      throw new ApiError(
        error.response.status || 400, 
        `WhatsApp API Error: ${metaError.message || 'Unknown error'}. Code: ${metaError.code || 'N/A'}`
      );
    }
    if (error instanceof ApiError) {
      throw error;
    }
    next(error);
  }
});

// @route   GET /api/whatsapp/status
// @desc    Check WhatsApp connection status
// @access  Private
router.get('/status', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      return res.json({
        success: true,
        configured: false,
        connected: false,
        message: 'WhatsApp not configured',
      });
    }

    res.json({
      success: true,
      configured: true,
      connected: config.isActive,
      status: {
        deliveryEnabled: config.deliveryEnabled,
        paused: config.controls?.paused || false,
        messagesSentToday: config.messagesSentToday,
        dailyMessageLimit: config.dailyMessageLimit,
        lastMessageSentAt: config.lastMessageSentAt,
        recipientPhoneNumber: config.recipientPhoneNumber,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/whatsapp/pause
// @desc    Pause WhatsApp notifications
// @access  Private
router.post('/pause', async (req: AuthRequest, res, next) => {
  try {
    const { duration } = req.body; // Duration in minutes
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured');
    }

    const pausedUntil = duration
      ? new Date(Date.now() + duration * 60 * 1000)
      : undefined;

    config.controls = {
      ...config.controls,
      paused: true,
      pausedUntil,
    };

    await configRepository.save(config);

    res.json({
      success: true,
      message: 'WhatsApp notifications paused',
      pausedUntil,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/whatsapp/resume
// @desc    Resume WhatsApp notifications
// @access  Private
router.post('/resume', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured');
    }

    config.controls = {
      ...config.controls,
      paused: false,
      pausedUntil: undefined,
    };

    await configRepository.save(config);

    res.json({
      success: true,
      message: 'WhatsApp notifications resumed',
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/whatsapp/status
// @desc    Get WhatsApp connection status
// @access  Private
router.get('/status', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId!, isActive: true },
    });

    res.json({
      configured: !!config,
      connected: config?.isActive && config?.deliveryEnabled && !!config?.accessToken,
      isPaused: config?.controls?.paused || false,
    });
  } catch (error) {
    res.json({ configured: false, connected: false, isPaused: false });
  }
});

// @route   POST /api/whatsapp/verify
// @desc    Verify WhatsApp credentials with Meta API
// @access  Private
router.post('/verify', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured');
    }

    const accessToken = decrypt(config.accessToken);
    if (!accessToken || accessToken.length < 10) {
      throw new ApiError(400, 'Invalid access token. Please re-enter your credentials.');
    }

    // Verify access token by calling Meta Graph API to get phone number info
    try {
      const response = await axios.get(
        `https://graph.facebook.com/v18.0/${config.phoneNumberId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
          params: {
            fields: 'display_phone_number,verified_name,quality_rating',
          },
        }
      );

      logger.info('WhatsApp credentials verified successfully:', response.data);

      res.json({
        success: true,
        message: 'WhatsApp credentials verified successfully',
        phoneInfo: {
          displayPhoneNumber: response.data.display_phone_number,
          verifiedName: response.data.verified_name,
          qualityRating: response.data.quality_rating,
        },
      });
    } catch (apiError: any) {
      logger.error('WhatsApp verification failed:', apiError.response?.data || apiError.message);
      const metaError = apiError.response?.data?.error;
      throw new ApiError(
        401,
        metaError?.message || 'Failed to verify WhatsApp credentials. Please check your access token and phone number ID.'
      );
    }
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/whatsapp/config
// @desc    Delete/Disconnect WhatsApp configuration
// @access  Private
router.delete('/config', async (req: AuthRequest, res, next) => {
  try {
    const configRepository = AppDataSource.getRepository(WhatsAppConfig);
    const config = await configRepository.findOne({
      where: { userId: req.userId! },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured');
    }

    await configRepository.remove(config);

    res.json({
      success: true,
      message: 'WhatsApp configuration removed successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
