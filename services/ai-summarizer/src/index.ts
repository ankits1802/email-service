import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { DataSource } from 'typeorm';
import amqp from 'amqplib';
import { createClient } from 'redis';
import winston from 'winston';
import crypto from 'crypto-js';

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'ai-summarizer.log' }),
  ],
});

// Database connection
const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'email_service',
  synchronize: false,
  logging: false,
  entities: [],
});

// Redis client
const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

// RabbitMQ
let rabbitChannel: amqp.Channel;

// Default AI clients (for users without custom keys)
const defaultOpenAI = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

const defaultAnthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

const defaultGemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const defaultXAI = new OpenAI({
  apiKey: process.env.XAI_API_KEY || '',
  baseURL: 'https://api.x.ai/v1',
});

const defaultDeepSeek = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY || '',
  baseURL: 'https://api.deepseek.com',
});

const defaultZAi = new OpenAI({
  apiKey: process.env.ZAI_API_KEY || '',
  baseURL: 'https://api.z.ai/v1', // Assuming Z.ai endpoint, will need verification
});

// Encryption helper
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-secret-key-change-this';

function decrypt(encrypted: string): string {
  const bytes = crypto.AES.decrypt(encrypted, ENCRYPTION_KEY);
  return bytes.toString(crypto.enc.Utf8);
}

interface EmailSummarizationTask {
  userId: string;
  emailLogId: string;
  emailContent: string;
  sender: string;
  subject: string;
}

interface AIConfig {
  id: string;
  user_id: string;
  provider: string;
  model: string;
  openai_api_key: string | null;
  anthropic_api_key: string | null;
  gemini_api_key: string | null;
  xai_api_key: string | null;
  deepseek_api_key: string | null;
  zai_api_key: string | null;
  use_default_key: boolean;
  system_prompt: string;
  user_message_template: string;
  refined_system_prompt: string | null;
  refined_user_template: string | null;
  temperature: number;
  max_tokens: number;
}

interface NotificationPreference {
  id: string;
  user_id: string;
  notify_on_priority_only: boolean;
  notify_on_whitelist_only: boolean;
  notify_on_keywords: string[] | null;
  exclude_keywords: string[] | null;
  min_importance_score: number;
  notification_template: string;
  include_draft_response: boolean;
}

// Get AI config for user
async function getAIConfig(userId: string): Promise<AIConfig> {
  const result = await AppDataSource.query(
    'SELECT * FROM ai_configs WHERE user_id = $1',
    [userId]
  );

  if (result && result.length > 0) {
    return result[0];
  }

  // Return default config
  return {
    id: '',
    user_id: userId,
    provider: 'openai',
    model: 'gpt-4-turbo-preview',
    openai_api_key: null,
    anthropic_api_key: null,
    gemini_api_key: null,
    xai_api_key: null,
    deepseek_api_key: null,
    zai_api_key: null,
    use_default_key: true,
    system_prompt: 'You are a helpful email assistant that creates concise, professional summaries and draft responses.',
    user_message_template: 'Summarize this email concisely:\n\nFrom: {sender}\nSubject: {subject}\n\nContent:\n{email_content}',
    refined_system_prompt: null,
    refined_user_template: null,
    temperature: 0.7,
    max_tokens: 500,
  };
}

// Get notification preferences
async function getNotificationPreferences(userId: string): Promise<NotificationPreference | null> {
  const result = await AppDataSource.query(
    'SELECT * FROM notification_preferences WHERE user_id = $1',
    [userId]
  );

  return result && result.length > 0 ? result[0] : null;
}

// Refine user prompts to ensure they align with system requirements
async function refinePrompts(systemPrompt: string, userTemplate: string): Promise<{ refinedSystem: string; refinedUser: string }> {
  try {
    const refinementPrompt = `You are an AI prompt engineer. Review and refine the following prompts to ensure they:
1. Maintain the core functionality of email summarization
2. Include proper formatting and structure
3. Don't violate any safety guidelines
4. Preserve user intent while optimizing for clarity

System Prompt: "${systemPrompt}"
User Template: "${userTemplate}"

Return a JSON object with keys "refinedSystem" and "refinedUser" containing the improved versions.`;

    const response = await defaultOpenAI.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: refinementPrompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const refined = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      refinedSystem: refined.refinedSystem || systemPrompt,
      refinedUser: refined.refinedUser || userTemplate,
    };
  } catch (error) {
    logger.error('Error refining prompts:', error);
    return { refinedSystem: systemPrompt, refinedUser: userTemplate };
  }
}

// Generate summary using user-specific config
async function generateSummary(
  config: AIConfig,
  emailContent: string,
  sender: string,
  subject: string
): Promise<string> {
  try {
    // Use refined prompts if available, otherwise refine on the fly
    let systemPrompt = config.refined_system_prompt || config.system_prompt;
    let userTemplate = config.refined_user_template || config.user_message_template;

    // If not refined yet, refine and store
    if (!config.refined_system_prompt || !config.refined_user_template) {
      const refined = await refinePrompts(config.system_prompt, config.user_message_template);
      systemPrompt = refined.refinedSystem;
      userTemplate = refined.refinedUser;

      // Store refined prompts
      await AppDataSource.query(
        'UPDATE ai_configs SET refined_system_prompt = $1, refined_user_template = $2 WHERE user_id = $3',
        [systemPrompt, userTemplate, config.user_id]
      );
    }

    // Replace placeholders in user template
    const userMessage = userTemplate
      .replace('{sender}', sender)
      .replace('{subject}', subject)
      .replace('{email_content}', emailContent);

    let useDefaultKey = config.use_default_key;

    // Get the appropriate API key for the current provider
    const getProviderKey = () => {
      switch (config.provider) {
        case 'openai': return config.openai_api_key;
        case 'anthropic': return config.anthropic_api_key;
        case 'gemini': return config.gemini_api_key;
        case 'xai': return config.xai_api_key;
        case 'deepseek': return config.deepseek_api_key;
        case 'zai': return config.zai_api_key;
        default: return null;
      }
    };

    const providerKey = getProviderKey();

    // OpenAI
    if (config.provider === 'openai') {
      const client = useDefaultKey || !providerKey
        ? defaultOpenAI
        : new OpenAI({ apiKey: decrypt(providerKey) });

      const response = await client.chat.completions.create({
        model: config.model || 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.max_tokens || 500,
      });

      return response.choices[0].message.content || 'Unable to generate summary';
    }
    
    // Anthropic
    else if (config.provider === 'anthropic') {
      const client: any = useDefaultKey || !providerKey
        ? defaultAnthropic
        : new Anthropic({ apiKey: decrypt(providerKey) });

      const response = await client.messages.create({
        model: config.model || 'claude-3-sonnet-20240229',
        max_tokens: config.max_tokens || 500,
        temperature: config.temperature || 0.7,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userMessage },
        ],
      });

      return response.content[0].type === 'text' ? response.content[0].text : 'Unable to generate summary';
    }
    
    // Google Gemini
    else if (config.provider === 'gemini') {
      const genAI = useDefaultKey || !providerKey
        ? defaultGemini
        : new GoogleGenerativeAI(decrypt(providerKey));

      const model = genAI.getGenerativeModel({ model: config.model || 'gemini-pro' });

      const prompt = `${systemPrompt}\n\n${userMessage}`;
      
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.max_tokens || 500,
        },
      });

      const response = await result.response;
      return response.text() || 'Unable to generate summary';
    }

    // xAI (Grok)
    else if (config.provider === 'xai') {
      const client = useDefaultKey || !providerKey
        ? defaultXAI
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.x.ai/v1' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'grok-beta',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.max_tokens || 500,
      });

      return response.choices[0].message.content || 'Unable to generate summary';
    }

    // DeepSeek
    else if (config.provider === 'deepseek') {
      const client = useDefaultKey || !providerKey
        ? defaultDeepSeek
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.deepseek.com' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.max_tokens || 500,
      });

      return response.choices[0].message.content || 'Unable to generate summary';
    }

    // Z.ai
    else if (config.provider === 'zai') {
      const client = useDefaultKey || !providerKey
        ? defaultZAi
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.z.ai/v1' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'z-1',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.max_tokens || 500,
      });

      return response.choices[0].message.content || 'Unable to generate summary';
    }

    throw new Error(`Unsupported AI provider: ${config.provider}`);
  } catch (error) {
    logger.error('Error generating summary:', error);
    throw error;
  }
}

// Generate draft response
async function generateDraftResponse(
  config: AIConfig,
  emailContent: string,
  sender: string,
  subject: string,
  summary: string
): Promise<string> {
  try {
    const draftPrompt = `Based on this email, generate a professional draft response:

From: ${sender}
Subject: ${subject}

Summary: ${summary}

Original Email:
${emailContent}

Generate a concise, professional response that addresses the key points.`;

    // Get the appropriate API key for the current provider
    const getProviderKey = () => {
      switch (config.provider) {
        case 'openai': return config.openai_api_key;
        case 'anthropic': return config.anthropic_api_key;
        case 'gemini': return config.gemini_api_key;
        case 'xai': return config.xai_api_key;
        case 'deepseek': return config.deepseek_api_key;
        case 'zai': return config.zai_api_key;
        default: return null;
      }
    };

    const providerKey = getProviderKey();

    if (config.provider === 'openai') {
      const client = config.use_default_key || !providerKey
        ? defaultOpenAI
        : new OpenAI({ apiKey: decrypt(providerKey) });

      const response = await client.chat.completions.create({
        model: config.model || 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a professional email assistant. Write clear, concise, and professional email responses.' },
          { role: 'user', content: draftPrompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return response.choices[0].message.content || '';
    } 
    
    else if (config.provider === 'anthropic') {
      const client: any = config.use_default_key || !providerKey
        ? defaultAnthropic
        : new Anthropic({ apiKey: decrypt(providerKey) });

      const response = await client.messages.create({
        model: config.model || 'claude-3-sonnet-20240229',
        max_tokens: 300,
        temperature: 0.7,
        system: 'You are a professional email assistant. Write clear, concise, and professional email responses.',
        messages: [
          { role: 'user', content: draftPrompt },
        ],
      });

      return response.content[0].type === 'text' ? response.content[0].text : '';
    }
    else if (config.provider === 'xai') {
      const client = config.use_default_key || !providerKey
        ? defaultXAI
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.x.ai/v1' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'grok-beta',
        messages: [
          { role: 'system', content: 'You are a professional email assistant. Write clear, concise, and professional email responses.' },
          { role: 'user', content: draftPrompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return response.choices[0].message.content || '';
    }

    
    else if (config.provider === 'gemini') {
      const genAI = config.use_default_key || !providerKey
        ? defaultGemini
        : new GoogleGenerativeAI(decrypt(providerKey));

      const model = genAI.getGenerativeModel({ model: config.model || 'gemini-pro' });

      const prompt = `You are a professional email assistant. Write clear, concise, and professional email responses.\n\n${draftPrompt}`;
      
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 300,
        },
      });

      const response = await result.response;
      return response.text() || '';
    }

    else if (config.provider === 'deepseek') {
      const client = config.use_default_key || !providerKey
        ? defaultDeepSeek
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.deepseek.com' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a professional email assistant. Write clear, concise, and professional email responses.' },
          { role: 'user', content: draftPrompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return response.choices[0].message.content || '';
    }

    else if (config.provider === 'zai') {
      const client = config.use_default_key || !providerKey
        ? defaultZAi
        : new OpenAI({ 
            apiKey: decrypt(providerKey),
            baseURL: 'https://api.z.ai/v1' 
          });

      const response = await client.chat.completions.create({
        model: config.model || 'z-1',
        messages: [
          { role: 'system', content: 'You are a professional email assistant. Write clear, concise, and professional email responses.' },
          { role: 'user', content: draftPrompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return response.choices[0].message.content || '';
    }

    return '';
  } catch (error) {
    logger.error('Error generating draft response:', error);
    return '';
  }
}

// Check if email should trigger notification based on preferences
function shouldNotify(
  emailLog: any,
  preferences: NotificationPreference | null,
  summary: string
): boolean {
  if (!preferences) return true;

  // Check keywords to include
  if (preferences.notify_on_keywords && preferences.notify_on_keywords.length > 0) {
    const content = `${emailLog.subject} ${emailLog.body_text} ${summary}`.toLowerCase();
    const hasKeyword = preferences.notify_on_keywords.some(kw => 
      content.includes(kw.toLowerCase())
    );
    if (!hasKeyword) return false;
  }

  // Check keywords to exclude
  if (preferences.exclude_keywords && preferences.exclude_keywords.length > 0) {
    const content = `${emailLog.subject} ${emailLog.body_text} ${summary}`.toLowerCase();
    const hasExcludeKeyword = preferences.exclude_keywords.some(kw => 
      content.includes(kw.toLowerCase())
    );
    if (hasExcludeKeyword) return false;
  }

  // Check whitelist only
  if (preferences.notify_on_whitelist_only && !emailLog.was_filtered) {
    return false;
  }

  // Check priority
  if (preferences.notify_on_priority_only && (!emailLog.priority || emailLog.priority < 1)) {
    return false;
  }

  return true;
}

// Format notification message using template
function formatNotificationMessage(
  template: string,
  emailLog: any,
  summary: string,
  draftResponse: string | null
): string {
  let message = template
    .replace('{sender}', emailLog.from)
    .replace('{subject}', emailLog.subject)
    .replace('{summary}', summary)
    .replace('{priority}', emailLog.priority ? `⭐`.repeat(emailLog.priority) : 'Normal');

  if (draftResponse && template.includes('{draft}')) {
    message = message.replace('{draft}', draftResponse);
  } else if (!template.includes('{draft}') && draftResponse) {
    message += `\n\n📝 *Draft Response:*\n${draftResponse}`;
  }

  return message;
}

// Process email summarization task
async function processEmailSummarization(task: EmailSummarizationTask): Promise<void> {
  try {
    logger.info(`Processing email summarization for user ${task.userId}`);

    // Get email log
    const emailLogResult = await AppDataSource.query(
      'SELECT * FROM email_logs WHERE id = $1',
      [task.emailLogId]
    );

    if (!emailLogResult || emailLogResult.length === 0) {
      logger.error(`Email log not found: ${task.emailLogId}`);
      return;
    }

    const emailLog = emailLogResult[0];

    // Check cache
    const cacheKey = `summary:${emailLog.message_id}`;
    let summary = await redisClient.get(cacheKey);

    if (!summary) {
      // Get AI config
      const aiConfig = await getAIConfig(task.userId);

      // Generate summary
      summary = await generateSummary(
        aiConfig,
        task.emailContent,
        task.sender,
        task.subject
      );

      // Cache summary for 24 hours
      await redisClient.setEx(cacheKey, 86400, summary);
    }

    // Update email log with summary
    await AppDataSource.query(
      'UPDATE email_logs SET summary = $1, status = $2, processed_at = CURRENT_TIMESTAMP WHERE id = $3',
      [summary, 'summarized', task.emailLogId]
    );

    // Get notification preferences
    const notifPrefs = await getNotificationPreferences(task.userId);

    // Check if we should send notification
    if (!shouldNotify(emailLog, notifPrefs, summary)) {
      logger.info('Email does not match notification criteria, skipping');
      return;
    }

    // Generate draft response if requested
    let draftResponse: string | null = null;
    if (!notifPrefs || notifPrefs.include_draft_response) {
      const aiConfig = await getAIConfig(task.userId);
      draftResponse = await generateDraftResponse(
        aiConfig,
        task.emailContent,
        task.sender,
        task.subject,
        summary
      );

      if (draftResponse) {
        await AppDataSource.query(
          'UPDATE email_logs SET draft_response = $1 WHERE id = $2',
          [draftResponse, task.emailLogId]
        );
      }
    }

    // Format notification message
    const template = notifPrefs?.notification_template || `📧 *New Email*

From: {sender}
Subject: {subject}

Summary:
{summary}

Priority: {priority}`;

    const message = formatNotificationMessage(template, emailLog, summary, draftResponse);

    // Queue notifications for WhatsApp and Telegram
    await queueNotifications(task.userId, task.emailLogId, message);

    logger.info(`Email summarization completed for ${task.emailLogId}`);
  } catch (error) {
    logger.error('Error processing email summarization:', error);
  }
}

// Queue notifications to WhatsApp and Telegram
async function queueNotifications(userId: string, emailLogId: string, message: string): Promise<void> {
  try {
    // Check for WhatsApp config
    const whatsappConfig = await AppDataSource.query(
      'SELECT id FROM whatsapp_configs WHERE user_id = $1 AND is_active = true',
      [userId]
    );

    if (whatsappConfig && whatsappConfig.length > 0) {
      const whatsappNotification = {
        userId,
        emailLogId,
        message,
        whatsappConfigId: whatsappConfig[0].id,
      };

      await rabbitChannel.sendToQueue(
        'whatsapp-notifications',
        Buffer.from(JSON.stringify(whatsappNotification)),
        { persistent: true }
      );

      // Create notification record
      await AppDataSource.query(
        `INSERT INTO notifications (user_id, email_log_id, channel, whatsapp_config_id, message, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userId, emailLogId, 'whatsapp', whatsappConfig[0].id, message, 'pending']
      );

      logger.info('WhatsApp notification queued');
    }

    // Check for Telegram config
    const telegramConfig = await AppDataSource.query(
      'SELECT id FROM telegram_configs WHERE user_id = $1 AND is_enabled = true',
      [userId]
    );

    if (telegramConfig && telegramConfig.length > 0) {
      const telegramNotification = {
        userId,
        emailLogId,
        message,
        telegramConfigId: telegramConfig[0].id,
      };

      await rabbitChannel.sendToQueue(
        'telegram-notifications',
        Buffer.from(JSON.stringify(telegramNotification)),
        { persistent: true }
      );

      // Create notification record
      await AppDataSource.query(
        `INSERT INTO notifications (user_id, email_log_id, channel, telegram_config_id, message, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userId, emailLogId, 'telegram', telegramConfig[0].id, message, 'pending']
      );

      logger.info('Telegram notification queued');
    }
  } catch (error) {
    logger.error('Error queuing notifications:', error);
  }
}

// Start message consumer
async function startMessageConsumer(): Promise<void> {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    rabbitChannel = await connection.createChannel();

    const queue = 'ai-summarization';
    await rabbitChannel.assertQueue(queue, { durable: true });
    await rabbitChannel.assertQueue('whatsapp-notifications', { durable: true });
    await rabbitChannel.assertQueue('telegram-notifications', { durable: true });
    
    rabbitChannel.prefetch(1);

    logger.info(`Waiting for messages in queue: ${queue}`);

    rabbitChannel.consume(queue, async (msg) => {
      if (msg) {
        try {
          const task: EmailSummarizationTask = JSON.parse(msg.content.toString());
          await processEmailSummarization(task);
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
    await AppDataSource.initialize();
    logger.info('Database connected');

    await redisClient.connect();
    logger.info('Redis connected');

    await startMessageConsumer();

    logger.info('AI Summarizer service initialized successfully (OpenAI, Anthropic, Gemini)');
  } catch (error) {
    logger.error('Error initializing service:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  if (rabbitChannel) await rabbitChannel.close();
  await redisClient.quit();
  await AppDataSource.destroy();
  process.exit(0);
});

// Start service
initialize();
