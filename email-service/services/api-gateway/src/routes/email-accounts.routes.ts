// @ts-nocheck
import { Router } from 'express';
import { AppDataSource } from '../database';
import { EmailAccount, EmailProvider } from '../entities/EmailAccount';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { ApiError } from '../middleware/errorHandler';
import { google } from 'googleapis';
import { config } from '../config';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import { RabbitMQConnection } from '../utils/rabbitmq';

const router = Router();

router.use(authenticate);
router.use(apiLimiter);

const oauth2Client = new google.auth.OAuth2(
  config.google.clientId,
  config.google.clientSecret,
  config.google.redirectUri
);

// @route   GET /api/email-accounts
// @desc    Get all email accounts for user
// @access  Private
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);
    
    const accounts = await emailAccountRepository.find({
      where: { userId: req.userId! },
      order: { createdAt: 'DESC' },
    });

    res.json({
      success: true,
      accounts: accounts.map((acc) => ({
        id: acc.id,
        provider: acc.provider,
        email: acc.email,
        isActive: acc.isActive,
        autoSync: acc.autoSync,
        syncIntervalMinutes: acc.syncIntervalMinutes,
        lastSyncAt: acc.lastSyncAt,
        settings: acc.settings || {
          markAsRead: false,
          priorityOnly: false,
          includeAttachments: true,
          composeReply: false,
          replyAction: 'none',
          autoReplyDelay: 5,
          summaryFormat: 'brief',
        },
        createdAt: acc.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/email-accounts/:id
// @desc    Get single email account details
// @access  Private
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    const account = await emailAccountRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!account) {
      throw new ApiError(404, 'Email account not found');
    }

    res.json({
      success: true,
      account: {
        id: account.id,
        provider: account.provider,
        email: account.email,
        isActive: account.isActive,
        autoSync: account.autoSync,
        syncIntervalMinutes: account.syncIntervalMinutes,
        lastSyncAt: account.lastSyncAt,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/email-accounts
// @desc    Create a new email account (manual IMAP)
// @access  Private
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const { provider, email, imapHost, imapPort, imapUser, imapPassword, syncIntervalMinutes } = req.body;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    // Check if account already exists
    const existing = await emailAccountRepository.findOne({
      where: { userId: req.userId!, email },
    });

    if (existing) {
      throw new ApiError(400, 'Email account already connected');
    }

    const account = emailAccountRepository.create({
      userId: req.userId!,
      provider: provider || EmailProvider.GMAIL,
      email,
      isActive: true,
      autoSync: true,
      syncIntervalMinutes: syncIntervalMinutes || 60,
    });

    await emailAccountRepository.save(account);

    res.status(201).json({
      success: true,
      account: {
        id: account.id,
        provider: account.provider,
        email: account.email,
        isActive: account.isActive,
        autoSync: account.autoSync,
        syncIntervalMinutes: account.syncIntervalMinutes,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/email-accounts/:id
// @desc    Update email account settings
// @access  Private
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { isActive, autoSync, syncIntervalMinutes } = req.body;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    const account = await emailAccountRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!account) {
      throw new ApiError(404, 'Email account not found');
    }

    if (typeof isActive === 'boolean') account.isActive = isActive;
    if (typeof autoSync === 'boolean') account.autoSync = autoSync;
    if (syncIntervalMinutes) account.syncIntervalMinutes = syncIntervalMinutes;

    await emailAccountRepository.save(account);

    res.json({
      success: true,
      account: {
        id: account.id,
        provider: account.provider,
        email: account.email,
        isActive: account.isActive,
        autoSync: account.autoSync,
        syncIntervalMinutes: account.syncIntervalMinutes,
        lastSyncAt: account.lastSyncAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/email-accounts/:id
// @desc    Delete an email account
// @access  Private
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    const account = await emailAccountRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!account) {
      throw new ApiError(404, 'Email account not found');
    }

    await emailAccountRepository.remove(account);

    res.json({
      success: true,
      message: 'Email account removed successfully',
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/email-accounts/:id/sync
// @desc    Trigger manual sync for an email account
// @access  Private
router.post('/:id/sync', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    const account = await emailAccountRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!account) {
      throw new ApiError(404, 'Email account not found');
    }

    // Trigger email sync via RabbitMQ
    try {
      await RabbitMQConnection.publishToQueue(config.rabbitmq.queues.emailSync, {
        userId: req.userId,
        accountId: account.id,
        email: account.email,
        provider: account.provider,
        syncType: 'manual',
        timestamp: new Date().toISOString(),
      });
      logger.info(`Manual sync triggered for account ${account.email} via RabbitMQ`);
    } catch (mqError) {
      logger.warn(`RabbitMQ not available, sync will be processed on next poll: ${mqError}`);
    }

    // Update last sync time
    account.lastSyncAt = new Date();
    await emailAccountRepository.save(account);

    res.json({
      success: true,
      message: 'Sync initiated. New emails will appear shortly.',
      lastSyncAt: account.lastSyncAt,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/email-accounts/oauth/:provider
// @desc    Get OAuth URL for email provider
// @access  Private
router.get('/oauth/:provider', async (req: AuthRequest, res, next) => {
  try {
    const { provider } = req.params;

    if (provider === 'gmail') {
      const scopes = [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.modify',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ];

      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
        prompt: 'consent',
        state: req.userId,
      });

      res.json({ success: true, url: authUrl });
    } else if (provider === 'outlook') {
      // Microsoft OAuth - requires Azure AD app registration
      const clientId = config.microsoft?.clientId;
      if (!clientId) {
        throw new ApiError(400, 'Outlook OAuth is not configured. Please use IMAP instead.');
      }
      const redirectUri = encodeURIComponent(config.microsoft?.redirectUri || `${config.frontendUrl}/oauth/callback/outlook`);
      const scopes = encodeURIComponent('openid profile email Mail.Read Mail.ReadWrite offline_access');
      const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${redirectUri}&scope=${scopes}&state=${req.userId}`;

      res.json({ success: true, url: authUrl });
    } else {
      // Yahoo, iCloud, and others don't support OAuth - use IMAP
      throw new ApiError(400, `OAuth is not available for ${provider}. Please use IMAP configuration instead.`);
    }
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/email-accounts/oauth/callback
// @desc    Handle OAuth callback
// @access  Private
router.post('/oauth/callback', async (req: AuthRequest, res, next) => {
  try {
    const { code, provider } = req.body;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    if (provider === 'gmail') {
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      // Get user email
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const { data: userInfo } = await oauth2.userinfo.get();

      if (!userInfo.email) {
        throw new ApiError(400, 'Could not retrieve email from Google');
      }

      // Check if account exists
      let account = await emailAccountRepository.findOne({
        where: { userId: req.userId!, email: userInfo.email },
      });

      if (account) {
        // Update tokens
        account.accessToken = encrypt(tokens.access_token!);
        if (tokens.refresh_token) {
          account.refreshToken = encrypt(tokens.refresh_token);
        }
        account.tokenExpiresAt = tokens.expiry_date ? new Date(tokens.expiry_date) : null;
      } else {
        // Create new account
        account = emailAccountRepository.create({
          userId: req.userId!,
          provider: EmailProvider.GMAIL,
          email: userInfo.email,
          accessToken: encrypt(tokens.access_token!),
          refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
          tokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          isActive: true,
          autoSync: true,
          syncIntervalMinutes: 60,
        });
      }

      await emailAccountRepository.save(account);

      res.json({
        success: true,
        account: {
          id: account.id,
          provider: account.provider,
          email: account.email,
          isActive: account.isActive,
        },
      });
    } else if (provider === 'outlook') {
      // Microsoft OAuth token exchange
      if (!config.microsoft?.clientId || !config.microsoft?.clientSecret) {
        throw new ApiError(400, 'Microsoft OAuth not configured on server');
      }

      const tokenEndpoint = `https://login.microsoftonline.com/${config.microsoft.tenantId || 'common'}/oauth2/v2.0/token`;
      
      const tokenParams = new URLSearchParams({
        client_id: config.microsoft.clientId,
        client_secret: config.microsoft.clientSecret,
        code: code,
        redirect_uri: config.microsoft.redirectUri,
        grant_type: 'authorization_code',
        scope: 'openid profile email Mail.Read Mail.ReadWrite offline_access',
      });

      const tokenResponse = await axios.post(tokenEndpoint, tokenParams.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      const tokens = tokenResponse.data;
      
      // Get user info from Microsoft Graph
      const userInfoResponse = await axios.get('https://graph.microsoft.com/v1.0/me', {
        headers: { 'Authorization': `Bearer ${tokens.access_token}` },
      });

      const userInfo = userInfoResponse.data;
      const email = userInfo.mail || userInfo.userPrincipalName;

      if (!email) {
        throw new ApiError(400, 'Could not retrieve email from Microsoft');
      }

      // Check if account exists
      let account = await emailAccountRepository.findOne({
        where: { userId: req.userId!, email: email },
      });

      if (account) {
        // Update tokens
        account.accessToken = encrypt(tokens.access_token);
        if (tokens.refresh_token) {
          account.refreshToken = encrypt(tokens.refresh_token);
        }
        account.tokenExpiresAt = tokens.expires_in 
          ? new Date(Date.now() + tokens.expires_in * 1000) 
          : null;
      } else {
        // Create new account
        account = emailAccountRepository.create({
          userId: req.userId!,
          provider: EmailProvider.OUTLOOK,
          email: email,
          accessToken: encrypt(tokens.access_token),
          refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
          tokenExpiresAt: tokens.expires_in 
            ? new Date(Date.now() + tokens.expires_in * 1000) 
            : null,
          isActive: true,
          autoSync: true,
          syncIntervalMinutes: 60,
        });
      }

      await emailAccountRepository.save(account);

      res.json({
        success: true,
        account: {
          id: account.id,
          provider: account.provider,
          email: account.email,
          isActive: account.isActive,
        },
      });
    } else {
      throw new ApiError(400, `OAuth callback not implemented for: ${provider}`);
    }
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/email-accounts/:id/settings
// @desc    Update email account processing settings
// @access  Private
router.put('/:id/settings', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { markAsRead, priorityOnly, includeAttachments, composeReply, replyAction, autoReplyDelay, summaryFormat } = req.body;
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    const account = await emailAccountRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!account) {
      throw new ApiError(404, 'Email account not found');
    }

    // Merge with existing settings
    const currentSettings = account.settings || {};
    const updatedSettings = {
      markAsRead: markAsRead !== undefined ? markAsRead : currentSettings.markAsRead ?? false,
      priorityOnly: priorityOnly !== undefined ? priorityOnly : currentSettings.priorityOnly ?? false,
      includeAttachments: includeAttachments !== undefined ? includeAttachments : currentSettings.includeAttachments ?? true,
      composeReply: composeReply !== undefined ? composeReply : currentSettings.composeReply ?? false,
      replyAction: replyAction !== undefined ? replyAction : currentSettings.replyAction ?? 'none',
      autoReplyDelay: autoReplyDelay !== undefined ? autoReplyDelay : currentSettings.autoReplyDelay ?? 5,
      summaryFormat: summaryFormat !== undefined ? summaryFormat : currentSettings.summaryFormat ?? 'brief',
    };

    account.settings = updatedSettings;
    await emailAccountRepository.save(account);

    res.json({
      success: true,
      message: 'Settings updated',
      account: {
        id: account.id,
        email: account.email,
        settings: account.settings,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
