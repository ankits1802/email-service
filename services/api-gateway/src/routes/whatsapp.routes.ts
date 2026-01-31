import { Router } from 'express';
import { AppDataSource } from '../database';
import { WhatsAppConfig } from '../entities/WhatsAppConfig';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler';
import { encrypt, decrypt } from '../utils/encryption';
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
      where: { userId: req.userId!, isActive: true },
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

    const { accessToken, phoneNumberId, recipientPhoneNumber, deliveryEnabled, dailyMessageLimit, controls } = req.body;

    if (accessToken) config.accessToken = encrypt(accessToken);
    if (phoneNumberId) config.phoneNumberId = phoneNumberId;
    if (recipientPhoneNumber) config.recipientPhoneNumber = recipientPhoneNumber;
    if (deliveryEnabled !== undefined) config.deliveryEnabled = deliveryEnabled;
    if (dailyMessageLimit) config.dailyMessageLimit = dailyMessageLimit;
    if (controls) config.controls = { ...config.controls, ...controls };

    await configRepository.save(config);

    res.json({
      success: true,
      message: 'Configuration updated successfully',
      config: {
        id: config.id,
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
      where: { userId: req.userId!, isActive: true },
    });

    if (!config) {
      throw new ApiError(404, 'WhatsApp not configured');
    }

    const message = req.body.message || '🧪 Test message from Email-WhatsApp Service';
    const accessToken = decrypt(config.accessToken);

    // Send WhatsApp message
    const response = await axios.post(
      `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
      {
        messaging_product: 'whatsapp',
        to: config.recipientPhoneNumber,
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

    res.json({
      success: true,
      message: 'Test message sent successfully',
      messageId: response.data.messages[0].id,
    });
  } catch (error: any) {
    if (error.response) {
      throw new ApiError(error.response.status, error.response.data.error?.message || 'Failed to send message');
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
      where: { userId: req.userId!, isActive: true },
    });

    if (!config) {
      return res.json({
        success: true,
        connected: false,
        message: 'WhatsApp not configured',
      });
    }

    res.json({
      success: true,
      connected: true,
      status: {
        deliveryEnabled: config.deliveryEnabled,
        paused: config.controls?.paused || false,
        messagesSentToday: config.messagesSentToday,
        dailyMessageLimit: config.dailyMessageLimit,
        lastMessageSentAt: config.lastMessageSentAt,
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

export default router;
