// @ts-nocheck
import { Router } from 'express';
import { AppDataSource } from '../database';
import { EmailLog, EmailStatus } from '../entities/EmailLog';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler';
import { RabbitMQConnection } from '../utils/rabbitmq';
import { config } from '../config';

const router = Router();

router.use(authenticate);
router.use(apiLimiter);

// @route   GET /api/emails
// @desc    Get user's processed emails
// @access  Private
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const emailRepository = AppDataSource.getRepository(EmailLog);

    const queryBuilder = emailRepository
      .createQueryBuilder('email')
      .where('email.userId = :userId', { userId: req.userId! })
      .orderBy('email.receivedAt', 'DESC')
      .skip((Number(page) - 1) * Number(limit))
      .take(Number(limit));

    if (status) {
      queryBuilder.andWhere('email.status = :status', { status });
    }

    const [emails, total] = await queryBuilder.getManyAndCount();

    res.json({
      success: true,
      emails: emails.map((email) => ({
        id: email.id,
        from: email.from,
        subject: email.subject,
        snippet: email.snippet,
        summary: email.summary,
        status: email.status,
        wasFiltered: email.wasFiltered,
        filterReason: email.filterReason,
        receivedAt: email.receivedAt,
        processedAt: email.processedAt,
        priority: email.priority,
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/emails/processing-status
// @desc    Get current email processing status and recent activity
// @access  Private
// NOTE: This route MUST be defined BEFORE /:id to avoid "processing-status" being matched as an ID
router.get('/processing-status', async (req: AuthRequest, res, next) => {
  try {
    const emailRepository = AppDataSource.getRepository(EmailLog);
    const { EmailAccount } = await import('../entities/EmailAccount');
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    // Get user's email accounts with their sync status
    const accounts = await emailAccountRepository.find({
      where: { userId: req.userId! },
      order: { lastSyncAt: 'DESC' },
    });

    // Get processing status - check for emails that are currently being processed
    const processingCount = await emailRepository.count({
      where: { userId: req.userId!, status: EmailStatus.PROCESSING },
    });

    // Get recent activity - last 5 processed emails
    const recentEmails = await emailRepository.find({
      where: { userId: req.userId! },
      order: { processedAt: 'DESC' },
      take: 5,
    });

    // Get last 24 hours stats
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [processedLast24h, summarizedLast24h] = await Promise.all([
      // Count emails received in last 24 hours (use receivedAt which is set when email first arrives)
      emailRepository
        .createQueryBuilder('email')
        .where('email.userId = :userId', { userId: req.userId! })
        .andWhere('email.receivedAt >= :since', { since: last24Hours })
        .getCount(),
      // Count summarized emails in last 24 hours
      emailRepository
        .createQueryBuilder('email')
        .where('email.userId = :userId', { userId: req.userId! })
        .andWhere('email.status = :status', { status: EmailStatus.SUMMARIZED })
        .andWhere('email.processedAt >= :since', { since: last24Hours })
        .getCount(),
    ]);

    // Determine overall status
    let overallStatus: 'idle' | 'syncing' | 'processing' | 'error' = 'idle';
    if (processingCount > 0) {
      overallStatus = 'processing';
    }

    // Check if any account is actively syncing (within last 2 minutes)
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const recentlyActiveAccounts = accounts.filter(
      (acc) => acc.lastSyncAt && new Date(acc.lastSyncAt) > twoMinutesAgo
    );
    if (recentlyActiveAccounts.length > 0) {
      overallStatus = 'syncing';
    }

    res.json({
      success: true,
      status: {
        overall: overallStatus,
        isProcessing: processingCount > 0,
        processingCount,
        accounts: accounts.map((acc) => ({
          id: acc.id,
          email: acc.email,
          provider: acc.provider,
          isActive: acc.isActive,
          lastSyncAt: acc.lastSyncAt,
          syncIntervalMinutes: acc.syncIntervalMinutes,
          nextSyncAt: acc.lastSyncAt
            ? new Date(new Date(acc.lastSyncAt).getTime() + acc.syncIntervalMinutes * 60 * 1000)
            : null,
        })),
        recentActivity: recentEmails.map((email) => ({
          id: email.id,
          from: email.from,
          subject: email.subject,
          status: email.status,
          processedAt: email.processedAt,
        })),
        stats24h: {
          processed: processedLast24h,
          summarized: summarizedLast24h,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/emails/:id
// @desc    Get email details
// @access  Private
router.get('/:id', validators.getEmail, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { id } = req.params;
    const emailRepository = AppDataSource.getRepository(EmailLog);

    const email = await emailRepository.findOne({
      where: { id, userId: req.userId! },
      relations: ['notifications'],
    });

    if (!email) {
      throw new ApiError(404, 'Email not found');
    }

    res.json({
      success: true,
      email: {
        id: email.id,
        messageId: email.messageId,
        threadId: email.threadId,
        from: email.from,
        subject: email.subject,
        snippet: email.snippet,
        bodyText: email.bodyText,
        summary: email.summary,
        draftResponse: email.draftResponse,
        status: email.status,
        filterMatches: email.filterMatches,
        wasFiltered: email.wasFiltered,
        filterReason: email.filterReason,
        receivedAt: email.receivedAt,
        processedAt: email.processedAt,
        priority: email.priority,
        notifications: email.notifications.map((n) => ({
          id: n.id,
          status: n.status,
          sentAt: n.sentAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/emails/:id/summary
// @desc    Get email summary
// @access  Private
router.get('/:id/summary', validators.getEmail, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { id } = req.params;
    const emailRepository = AppDataSource.getRepository(EmailLog);

    const email = await emailRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!email) {
      throw new ApiError(404, 'Email not found');
    }

    if (!email.summary) {
      throw new ApiError(404, 'Summary not available');
    }

    res.json({
      success: true,
      summary: email.summary,
      from: email.from,
      subject: email.subject,
      receivedAt: email.receivedAt,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/emails/:id/draft
// @desc    Generate draft response for email
// @access  Private
router.post('/:id/draft', validators.generateDraft, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { id } = req.params;
    const { context } = req.body;
    const emailRepository = AppDataSource.getRepository(EmailLog);

    const email = await emailRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!email) {
      throw new ApiError(404, 'Email not found');
    }

    // Queue draft generation
    await RabbitMQConnection.publishToQueue(config.rabbitmq.queues.summarization, {
      type: 'generate_draft',
      emailId: email.id,
      userId: req.userId,
      context: context || '',
    });

    res.json({
      success: true,
      message: 'Draft generation queued',
      emailId: email.id,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/emails/sync
// @desc    Force email sync
// @access  Private
router.post('/sync', async (req: AuthRequest, res, next) => {
  try {
    // Queue immediate email sync
    await RabbitMQConnection.publishToQueue(config.rabbitmq.queues.email, {
      type: 'force_sync',
      userId: req.userId,
    });

    res.json({
      success: true,
      message: 'Email sync initiated',
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/emails/stats
// @desc    Get email statistics
// @access  Private
router.get('/stats/overview', async (req: AuthRequest, res, next) => {
  try {
    const emailRepository = AppDataSource.getRepository(EmailLog);

    const [total, filtered, summarized, today] = await Promise.all([
      emailRepository.count({ where: { userId: req.userId! } }),
      emailRepository.count({ where: { userId: req.userId!, wasFiltered: true } }),
      emailRepository.count({
        where: { userId: req.userId!, status: EmailStatus.SUMMARIZED },
      }),
      emailRepository
        .createQueryBuilder('email')
        .where('email.userId = :userId', { userId: req.userId! })
        .andWhere('email.receivedAt >= :today', {
          today: new Date(new Date().setHours(0, 0, 0, 0)),
        })
        .getCount(),
    ]);

    res.json({
      success: true,
      stats: {
        total,
        filtered,
        summarized,
        today,
        passedFilter: total - filtered,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
