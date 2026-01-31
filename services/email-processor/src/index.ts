// @ts-nocheck
import { google } from 'googleapis';
import { CronJob } from 'cron';
import { DatabaseConnection, AppDataSource } from './database/connection';
import { RedisClient } from './utils/redis';
import { RabbitMQConnection } from './utils/rabbitmq';
import { logger } from './utils/logger';
import { config } from './config';
import { EmailAccount } from './entities/EmailAccount';
import { EmailLog, EmailStatus } from './entities/EmailLog';
import { FilterRule, FilterType } from './entities/FilterRule';
import { decrypt } from './utils/encryption';

class EmailProcessorService {
  private cronJobs: Map<string, CronJob> = new Map();

  async start(): Promise<void> {
    try {
      logger.info('Starting Email Processor Service...');

      // Initialize connections
      await DatabaseConnection.initialize();
      await RedisClient.connect();
      await RabbitMQConnection.connect();

      // Start monitoring active email accounts
      await this.startEmailMonitoring();

      // Listen for force sync requests
      await this.listenForSyncRequests();

      logger.info('✅ Email Processor Service started successfully');
    } catch (error) {
      logger.error('Failed to start Email Processor Service:', error);
      process.exit(1);
    }
  }

  private async startEmailMonitoring(): Promise<void> {
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);
    const activeAccounts = await emailAccountRepository.find({
      where: { isActive: true, autoSync: true },
      relations: ['user'],
    });

    logger.info(`Found ${activeAccounts.length} active email accounts to monitor`);

    for (const account of activeAccounts) {
      await this.scheduleEmailCheck(account);
    }
  }

  private async scheduleEmailCheck(account: EmailAccount): Promise<void> {
    const cronExpression = `*/${account.syncIntervalMinutes} * * * *`;
    
    const job = new CronJob(cronExpression, async () => {
      await this.processEmailsForAccount(account.id);
    });

    job.start();
    this.cronJobs.set(account.id, job);
    
    logger.info(`Scheduled email check for account ${account.email} every ${account.syncIntervalMinutes} minutes`);
  }

  private async processEmailsForAccount(accountId: string): Promise<void> {
    try {
      const emailAccountRepository = AppDataSource.getRepository(EmailAccount);
      const account = await emailAccountRepository.findOne({
        where: { id: accountId },
        relations: ['user'],
      });

      if (!account || !account.isActive) {
        logger.warn(`Account ${accountId} is not active or not found`);
        return;
      }

      logger.info(`Processing emails for account: ${account.email}`);

      // Setup Gmail API
      const oauth2Client = new google.auth.OAuth2(
        config.google.clientId,
        config.google.clientSecret,
        config.google.redirectUri
      );

      oauth2Client.setCredentials({
        access_token: decrypt(account.accessToken),
        refresh_token: account.refreshToken ? decrypt(account.refreshToken) : undefined,
      });

      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

      // Get new messages since last sync
      const query = account.lastHistoryId
        ? { userId: 'me', startHistoryId: account.lastHistoryId }
        : {
            userId: 'me',
            q: `in:inbox after:${Math.floor(Date.now() / 1000 - 3600)}`,
          };

      let messages: any[] = [];
      
      if (account.lastHistoryId) {
        // Use history API for incremental sync
        const historyResponse = await gmail.users.history.list(query);
        const history = historyResponse.data.history || [];
        
        messages = history
          .flatMap((h: any) => h.messagesAdded || [])
          .map((m: any) => m.message);
      } else {
        // Full inbox search for first sync
        const messagesResponse = await gmail.users.messages.list({
          userId: 'me',
          q: query.q,
          maxResults: 50,
        });
        messages = messagesResponse.data.messages || [];
      }

      logger.info(`Found ${messages.length} new messages`);

      // Process each message
      for (const message of messages) {
        await this.processMessage(gmail, account, message.id);
      }

      // Update last sync time
      account.lastSyncAt = new Date();
      await emailAccountRepository.save(account);

    } catch (error) {
      logger.error(`Error processing emails for account ${accountId}:`, error);
    }
  }

  private async processMessage(
    gmail: any,
    account: EmailAccount,
    messageId: string
  ): Promise<void> {
    try {
      const emailLogRepository = AppDataSource.getRepository(EmailLog);

      // Check if message already processed
      const existing = await emailLogRepository.findOne({
        where: { messageId },
      });

      if (existing) {
        logger.debug(`Message ${messageId} already processed`);
        return;
      }

      // Get message details
      const messageResponse = await gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full',
      });

      const messageData = messageResponse.data;
      const headers = messageData.payload.headers;

      const from = headers.find((h: any) => h.name === 'From')?.value || '';
      const subject = headers.find((h: any) => h.name === 'Subject')?.value || '';
      const date = headers.find((h: any) => h.name === 'Date')?.value || '';

      // Extract body
      let bodyText = '';
      if (messageData.payload.parts) {
        const textPart = messageData.payload.parts.find((p: any) => p.mimeType === 'text/plain');
        if (textPart && textPart.body.data) {
          bodyText = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
        }
      } else if (messageData.payload.body.data) {
        bodyText = Buffer.from(messageData.payload.body.data, 'base64').toString('utf-8');
      }

      // Apply filters
      const filterResult = await this.applyFilters(account.userId, from, subject, bodyText);

      // Create email log
      const emailLog = emailLogRepository.create({
        userId: account.userId,
        messageId: messageData.id,
        threadId: messageData.threadId,
        from,
        subject,
        snippet: messageData.snippet,
        bodyText: bodyText.substring(0, 5000), // Limit storage
        status: filterResult.passed ? EmailStatus.PENDING : EmailStatus.FILTERED,
        wasFiltered: !filterResult.passed,
        filterReason: filterResult.reason,
        filterMatches: filterResult.matches,
        receivedAt: new Date(date),
        priority: filterResult.priority,
      });

      await emailLogRepository.save(emailLog);

      if (filterResult.passed) {
        // Queue for summarization
        await RabbitMQConnection.publishToQueue(config.rabbitmq.queues.summarization, {
          type: 'summarize_email',
          emailId: emailLog.id,
          userId: account.userId,
        });

        logger.info(`Email ${messageId} queued for summarization`);
      } else {
        logger.info(`Email ${messageId} filtered out: ${filterResult.reason}`);
      }

    } catch (error) {
      logger.error(`Error processing message ${messageId}:`, error);
    }
  }

  private async applyFilters(
    userId: string,
    from: string,
    subject: string,
    body: string
  ): Promise<{
    passed: boolean;
    reason?: string;
    priority: number;
    matches: any;
  }> {
    const filterRepository = AppDataSource.getRepository(FilterRule);
    const filters = await filterRepository.find({
      where: { userId, isActive: true },
      order: { priority: 'ASC' },
    });

    const matches = {
      whitelistEmails: [] as string[],
      whitelistPhrases: [] as string[],
      blacklistEmails: [] as string[],
      blacklistPhrases: [] as string[],
    };

    const matchResult = from.match(/<(.+?)>/);
    const fromEmail = matchResult ? matchResult[1] : from.toLowerCase();
    const searchText = `${subject} ${body}`.toLowerCase();

    // Check blacklisted emails first (highest block priority)
    const blacklistEmails = filters.filter((f) => f.type === FilterType.BLACKLIST_EMAIL);
    for (const filter of blacklistEmails) {
      if (fromEmail.includes(filter.value.toLowerCase())) {
        matches.blacklistEmails.push(filter.value);
        return {
          passed: false,
          reason: `Blacklisted email: ${filter.value}`,
          priority: 0,
          matches,
        };
      }
    }

    // Check whitelisted phrases (priority 1)
    const whitelistPhrases = filters.filter((f) => f.type === FilterType.WHITELIST_PHRASE);
    for (const filter of whitelistPhrases) {
      const searchValue = filter.isCaseSensitive ? filter.value : filter.value.toLowerCase();
      const searchIn = filter.isCaseSensitive ? `${subject} ${body}` : searchText;
      
      if (searchIn.includes(searchValue)) {
        matches.whitelistPhrases.push(filter.value);
        // Check for blacklisted phrases in whitelisted email
        const hasBlacklistPhrase = await this.hasBlacklistPhrase(userId, subject, body);
        if (hasBlacklistPhrase) {
          return {
            passed: false,
            reason: 'Contains blacklisted phrase despite whitelisted phrase',
            priority: 0,
            matches,
          };
        }
        return { passed: true, priority: 1, matches };
      }
    }

    // Check whitelisted emails (priority 2)
    const whitelistEmails = filters.filter((f) => f.type === FilterType.WHITELIST_EMAIL);
    for (const filter of whitelistEmails) {
      if (fromEmail.includes(filter.value.toLowerCase())) {
        matches.whitelistEmails.push(filter.value);
        // Check for blacklisted phrases
        const hasBlacklistPhrase = await this.hasBlacklistPhrase(userId, subject, body);
        if (hasBlacklistPhrase) {
          return {
            passed: false,
            reason: 'Contains blacklisted phrase from whitelisted email',
            priority: 0,
            matches,
          };
        }
        return { passed: true, priority: 2, matches };
      }
    }

    // Check blacklisted phrases
    const blacklistPhrases = filters.filter((f) => f.type === FilterType.BLACKLIST_PHRASE);
    for (const filter of blacklistPhrases) {
      const searchValue = filter.isCaseSensitive ? filter.value : filter.value.toLowerCase();
      const searchIn = filter.isCaseSensitive ? `${subject} ${body}` : searchText;
      
      if (searchIn.includes(searchValue)) {
        matches.blacklistPhrases.push(filter.value);
        return {
          passed: false,
          reason: `Blacklisted phrase: ${filter.value}`,
          priority: 0,
          matches,
        };
      }
    }

    // No filters matched - pass through with low priority
    return { passed: true, priority: 3, matches };
  }

  private async hasBlacklistPhrase(userId: string, subject: string, body: string): Promise<boolean> {
    const filterRepository = AppDataSource.getRepository(FilterRule);
    const blacklistPhrases = await filterRepository.find({
      where: { userId, type: FilterType.BLACKLIST_PHRASE, isActive: true },
    });

    const searchText = `${subject} ${body}`.toLowerCase();

    for (const filter of blacklistPhrases) {
      const searchValue = filter.isCaseSensitive ? filter.value : filter.value.toLowerCase();
      const searchIn = filter.isCaseSensitive ? `${subject} ${body}` : searchText;
      
      if (searchIn.includes(searchValue)) {
        return true;
      }
    }

    return false;
  }

  private async listenForSyncRequests(): Promise<void> {
    await RabbitMQConnection.consume(
      config.rabbitmq.queues.email,
      async (message: any) => {
        if (message.type === 'force_sync') {
          logger.info(`Force sync requested for user ${message.userId}`);
          const emailAccountRepository = AppDataSource.getRepository(EmailAccount);
          const accounts = await emailAccountRepository.find({
            where: { userId: message.userId, isActive: true },
          });

          for (const account of accounts) {
            await this.processEmailsForAccount(account.id);
          }
        }
      }
    );
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down Email Processor Service...');
    
    // Stop all cron jobs
    this.cronJobs.forEach((job) => job.stop());
    this.cronJobs.clear();

    await DatabaseConnection.close();
    await RedisClient.disconnect();
    await RabbitMQConnection.close();
    
    process.exit(0);
  }
}

const service = new EmailProcessorService();
service.start();

process.on('SIGTERM', () => service.shutdown());
process.on('SIGINT', () => service.shutdown());

export default service;
