import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { google } from 'googleapis';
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
  database: process.env.DB_NAME || 'email_whatsapp_service',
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
  baseURL: process.env.ZAI_API_URL || 'https://api.z.ai/v1', // Z.ai endpoint - configure ZAI_API_URL if different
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
  summary_length: 'short' | 'medium' | 'long';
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
  save_draft_to_email: boolean;
  auto_reply_enabled: boolean;
  auto_reply_delay_minutes: number;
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
    system_prompt: 'You are an email summarization assistant. Your task is to create ONLY a concise summary of the email content. DO NOT include suggested responses, draft replies, or any \"Suggested Response\" sections. Only provide the summary.',
    user_message_template: 'Summarize this email concisely (DO NOT include any suggested response or draft reply - ONLY provide the summary):\n\nFrom: {sender}\nSubject: {subject}\n\nContent:\n{email_content}',
    refined_system_prompt: null,
    refined_user_template: null,
    temperature: 0.7,
    max_tokens: 500,
    summary_length: 'medium',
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

// User info interface
interface UserInfo {
  id: string;
  email: string;
  name: string;
}

// Get user info by ID
async function getUserInfo(userId: string): Promise<UserInfo | null> {
  const result = await AppDataSource.query(
    'SELECT id, email, name FROM users WHERE id = $1',
    [userId]
  );

  if (result && result.length > 0) {
    return {
      id: result[0].id,
      email: result[0].email,
      name: result[0].name || result[0].email.split('@')[0], // Fallback to email prefix
    };
  }
  return null;
}

// Extract sender name from email address
function extractSenderName(fromField: string): string {
  // Format: "John Doe <john@example.com>" or just "john@example.com"
  const nameMatch = fromField.match(/^([^<]+)\s*</);
  if (nameMatch) {
    return nameMatch[1].trim().replace(/"/g, '');
  }
  // Just email, use part before @
  const emailMatch = fromField.match(/([^@]+)@/);
  return emailMatch ? emailMatch[1] : fromField;
}

// Email account interface
interface EmailAccountCredentials {
  id: string;
  user_id: string;
  email: string;
  access_token: string;
  refresh_token: string;
  token_expires_at: Date | null;
}

// Get email account credentials for a user
async function getEmailAccountCredentials(userId: string): Promise<EmailAccountCredentials | null> {
  const result = await AppDataSource.query(
    'SELECT id, user_id, email, access_token, refresh_token, token_expires_at FROM email_accounts WHERE user_id = $1 AND is_active = true AND provider = $2 LIMIT 1',
    [userId, 'gmail']
  );

  return result && result.length > 0 ? result[0] : null;
}

// Create Gmail OAuth2 client with user credentials
async function createGmailClient(userId: string): Promise<{ gmail: any; userEmail: string } | null> {
  try {
    const credentials = await getEmailAccountCredentials(userId);
    if (!credentials || !credentials.access_token || !credentials.refresh_token) {
      logger.error(`No Gmail credentials found for user ${userId}`);
      return null;
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    // Decrypt tokens
    const accessToken = decrypt(credentials.access_token);
    const refreshToken = decrypt(credentials.refresh_token);

    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    // Set up automatic token refresh
    oauth2Client.on('tokens', async (tokens) => {
      if (tokens.access_token) {
        try {
          const encryptedToken = crypto.AES.encrypt(tokens.access_token, ENCRYPTION_KEY).toString();
          await AppDataSource.query(
            'UPDATE email_accounts SET access_token = $1, token_expires_at = $2 WHERE id = $3',
            [encryptedToken, tokens.expiry_date ? new Date(tokens.expiry_date) : null, credentials.id]
          );
          logger.info(`Updated access token for email account ${credentials.id}`);
        } catch (error) {
          logger.error('Failed to save refreshed token:', error);
        }
      }
    });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    return { gmail, userEmail: credentials.email };
  } catch (error) {
    logger.error('Error creating Gmail client:', error);
    return null;
  }
}

// Create RFC 2822 formatted email message
function createEmailMessage(
  to: string,
  from: string,
  subject: string,
  body: string,
  messageId: string,
  threadId: string
): string {
  // Ensure subject has Re: prefix for replies
  const replySubject = subject.startsWith('Re:') ? subject : `Re: ${subject}`;

  // Create email headers and body in RFC 2822 format
  const emailLines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${replySubject}`,
    `In-Reply-To: ${messageId}`,
    `References: ${messageId}`,
    'Content-Type: text/plain; charset=UTF-8',
    'MIME-Version: 1.0',
    '',
    body,
  ];

  const email = emailLines.join('\r\n');
  
  // Encode as base64url
  return Buffer.from(email)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// Save draft to Gmail in the same thread
async function saveGmailDraft(
  userId: string,
  emailLog: any,
  draftResponse: string
): Promise<string | null> {
  try {
    const gmailClient = await createGmailClient(userId);
    if (!gmailClient) {
      logger.error(`Could not create Gmail client for user ${userId}`);
      return null;
    }

    const { gmail, userEmail } = gmailClient;

    // Create the email message
    const rawMessage = createEmailMessage(
      emailLog.from, // Reply to the original sender
      userEmail,
      emailLog.subject,
      draftResponse,
      emailLog.message_id,
      emailLog.thread_id
    );

    // Create draft in the same thread
    const draft = await gmail.users.drafts.create({
      userId: 'me',
      requestBody: {
        message: {
          raw: rawMessage,
          threadId: emailLog.thread_id,
        },
      },
    });

    const draftId = draft.data.id;
    logger.info(`Created Gmail draft ${draftId} for email log ${emailLog.id}`);

    // Update email log with draft ID
    await AppDataSource.query(
      'UPDATE email_logs SET gmail_draft_id = $1 WHERE id = $2',
      [draftId, emailLog.id]
    );

    return draftId;
  } catch (error) {
    logger.error('Error saving Gmail draft:', error);
    return null;
  }
}

// Send reply email via Gmail in the same thread
async function sendGmailReply(
  userId: string,
  emailLog: any,
  draftResponse: string
): Promise<boolean> {
  try {
    const gmailClient = await createGmailClient(userId);
    if (!gmailClient) {
      logger.error(`Could not create Gmail client for user ${userId}`);
      return false;
    }

    const { gmail, userEmail } = gmailClient;

    // Create the email message
    const rawMessage = createEmailMessage(
      emailLog.from, // Reply to the original sender
      userEmail,
      emailLog.subject,
      draftResponse,
      emailLog.message_id,
      emailLog.thread_id
    );

    // Send the message in the same thread
    const sentMessage = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: rawMessage,
        threadId: emailLog.thread_id,
      },
    });

    logger.info(`Sent Gmail reply ${sentMessage.data.id} for email log ${emailLog.id}`);

    // Update email log to mark reply as sent
    await AppDataSource.query(
      'UPDATE email_logs SET gmail_reply_sent = true, gmail_reply_sent_at = CURRENT_TIMESTAMP WHERE id = $1',
      [emailLog.id]
    );

    return true;
  } catch (error) {
    logger.error('Error sending Gmail reply:', error);
    return false;
  }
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

// Helper to ensure temperature is a valid number
function ensureNumber(value: any, defaultValue: number): number {
  if (value === null || value === undefined) return defaultValue;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}

// Generate summary using user-specific config
async function generateSummary(
  config: AIConfig,
  emailContent: string,
  sender: string,
  subject: string
): Promise<string> {
  // Ensure temperature and max_tokens are proper numbers
  const temperature = ensureNumber(config.temperature, 0.7);
  
  // Adjust maxTokens based on summary_length preference
  const summaryLengthMultipliers: Record<string, number> = {
    'short': 0.5,
    'medium': 1.0,
    'long': 2.0
  };
  const lengthMultiplier = summaryLengthMultipliers[config.summary_length] || 1.0;
  const baseMaxTokens = ensureNumber(config.max_tokens, 500);
  const maxTokens = Math.round(baseMaxTokens * lengthMultiplier);
  
  // Adjust system prompt based on summary length
  const lengthInstructions: Record<string, string> = {
    'short': 'Keep the summary very brief, 2-3 sentences maximum.',
    'medium': 'Provide a moderate summary with key points, 4-6 sentences.',
    'long': 'Provide a detailed summary covering all important aspects of the email.'
  };
  const lengthInstruction = lengthInstructions[config.summary_length] || lengthInstructions['medium'];
  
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
    
    // Ensure system prompt doesn't generate suggested responses and includes length guidance
    systemPrompt = systemPrompt + `\n\nIMPORTANT: Generate ONLY a summary. Do NOT include any \"Suggested Response\", \"Draft Response\", \"Recommended Reply\", or similar sections. Only provide the email summary. ${lengthInstruction}`;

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
        temperature: temperature,
        max_tokens: maxTokens,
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
        max_tokens: maxTokens,
        temperature: temperature,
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
          temperature: temperature,
          maxOutputTokens: maxTokens,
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
        temperature: temperature,
        max_tokens: maxTokens,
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
        temperature: temperature,
        max_tokens: maxTokens,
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
        temperature: temperature,
        max_tokens: maxTokens,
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
  summary: string,
  userName: string = ''
): Promise<string> {
  try {
    const senderName = extractSenderName(sender);
    const signatureName = userName || 'User';
    
    const draftPrompt = `Based on this email, generate a professional draft response.

IMPORTANT RULES:
1. DO NOT use any placeholders like [Your name], [Your Name], [your name], [Name], etc.
2. The response MUST be signed with the exact name: "${signatureName}"
3. Address the sender as: "${senderName}"
4. Generate a complete, ready-to-send response with no placeholders.

From: ${sender}
Subject: ${subject}

Summary: ${summary}

Original Email:
${emailContent}

Generate a concise, professional response that addresses the key points. Sign it with "${signatureName}".`;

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

  // Check minimum importance score
  if (preferences.min_importance_score > 0) {
    const emailImportanceScore = emailLog.importance_score || 0;
    if (emailImportanceScore < preferences.min_importance_score) {
      return false;
    }
  }

  return true;
}

// Generate deeplink for email based on provider
function generateDeeplink(emailLog: any): string {
  const provider = emailLog.provider || 'gmail';
  const messageId = emailLog.message_id;
  
  switch (provider.toLowerCase()) {
    case 'gmail':
      // Gmail deep link format
      return `https://mail.google.com/mail/u/0/#inbox/${messageId}`;
    case 'outlook':
      // Outlook web deep link (requires proper messageId format)
      return `https://outlook.live.com/mail/0/deeplink/read/${encodeURIComponent(messageId)}`;
    default:
      return `https://mail.google.com/mail/u/0/#inbox/${messageId}`;
  }
}

// Convert markdown to WhatsApp-friendly format
function formatForWhatsApp(text: string): string {
  // WhatsApp uses:
  // *bold* - keep as is
  // _italic_ - keep as is  
  // ~strikethrough~ - keep as is
  // ```code``` - keep as is
  // But doesn't support markdown lists with -, needs plain text
  
  let formatted = text
    // Convert ** bold ** to *bold*
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    // Convert headers (## Header) to bold
    .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
    // Convert markdown links [text](url) to plain text with URL
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1: $2')
    // Convert bullet points - to •
    .replace(/^[\-\*]\s+/gm, '• ')
    // Convert numbered lists
    .replace(/^\d+\.\s+/gm, (match) => match)
    // Remove excessive newlines (max 2)
    .replace(/\n{3,}/g, '\n\n');
  
  return formatted;
}

// Convert markdown to Telegram-friendly format (Telegram supports more markdown)
function formatForTelegram(text: string): string {
  // Telegram supports:
  // *bold*
  // _italic_
  // `inline code`
  // ```code blocks```
  // [inline URL](http://url)
  // But parse_mode must be set to 'Markdown' or 'MarkdownV2'
  
  let formatted = text
    // Convert ** bold ** to *bold*
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    // Convert headers to bold
    .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
    // Keep markdown links as they work in Telegram
    // Convert bullet points
    .replace(/^[\-]\s+/gm, '• ')
    // Remove excessive newlines (max 2)
    .replace(/\n{3,}/g, '\n\n');
  
  return formatted;
}

// Format notification message using template
function formatNotificationMessage(
  template: string,
  emailLog: any,
  summary: string,
  draftResponse: string | null,
  platform: 'whatsapp' | 'telegram' = 'telegram'
): string {
  const deeplink = generateDeeplink(emailLog);
  
  let message = template
    .replace('{sender}', emailLog.from)
    .replace('{subject}', emailLog.subject)
    .replace('{summary}', summary)
    .replace('{priority}', emailLog.priority ? `⭐`.repeat(emailLog.priority) : 'Normal')
    .replace('{deeplink}', deeplink);

  // Only include draft in notification if EXPLICITLY requested in the template with {draft}
  // Otherwise, drafts are saved to Gmail, not sent in notifications
  if (draftResponse && template.includes('{draft}')) {
    message = message.replace('{draft}', draftResponse);
  } else {
    // Remove any {draft} placeholder if no draft response
    message = message.replace('{draft}', '');
  }
  
  // NOTE: Draft responses are saved to Gmail drafts, NOT included in WhatsApp/Telegram notifications
  // Users can view and send drafts from their email client

  // Add deeplink if not in template
  if (!template.includes('{deeplink}')) {
    message += `\n\n🔗 View Email: ${deeplink}`;
  }

  // Apply platform-specific formatting
  if (platform === 'whatsapp') {
    return formatForWhatsApp(message);
  } else {
    return formatForTelegram(message);
  }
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
    
    // Get user info for personalized drafts
    const userInfo = await getUserInfo(task.userId);
    const userName = userInfo?.name || '';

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
        summary,
        userName // Pass user's actual name
      );
      
      // Post-process to remove any remaining placeholder patterns
      if (draftResponse) {
        draftResponse = draftResponse
          .replace(/\[Your name\]/gi, userName || 'User')
          .replace(/\[Your Name\]/gi, userName || 'User')
          .replace(/\[Name\]/gi, userName || 'User')
          .replace(/\[your name\]/gi, userName || 'User')
          .replace(/\[User\]/gi, userName || 'User');
      }

      if (draftResponse) {
        await AppDataSource.query(
          'UPDATE email_logs SET draft_response = $1 WHERE id = $2',
          [draftResponse, task.emailLogId]
        );

        // Handle Gmail draft saving or auto-reply
        if (notifPrefs?.auto_reply_enabled) {
          // Auto-reply: send the response immediately (or with delay if configured)
          const delayMinutes = notifPrefs.auto_reply_delay_minutes || 0;
          
          if (delayMinutes > 0) {
            // Schedule delayed reply (for now, we'll just log it - in production you'd use a job queue)
            logger.info(`Auto-reply scheduled with ${delayMinutes} minute delay for email ${task.emailLogId}`);
            // For immediate implementation, we save as draft and note the delay
            // A separate scheduler could pick these up and send them
            const draftId = await saveGmailDraft(task.userId, emailLog, draftResponse);
            if (draftId) {
              logger.info(`Draft saved (pending auto-send in ${delayMinutes} minutes): ${draftId}`);
            }
          } else {
            // Send immediately
            const sent = await sendGmailReply(task.userId, emailLog, draftResponse);
            if (sent) {
              logger.info(`Auto-reply sent successfully for email ${task.emailLogId}`);
            } else {
              logger.error(`Failed to send auto-reply for email ${task.emailLogId}`);
              // Fallback: save as draft if send fails
              await saveGmailDraft(task.userId, emailLog, draftResponse);
            }
          }
        } else if (notifPrefs?.save_draft_to_email) {
          // Just save as draft in Gmail
          const draftId = await saveGmailDraft(task.userId, emailLog, draftResponse);
          if (draftId) {
            logger.info(`Draft saved to Gmail for email ${task.emailLogId}: ${draftId}`);
          } else {
            logger.error(`Failed to save draft to Gmail for email ${task.emailLogId}`);
          }
        }
      }
    }

    // Format notification message
    const template = notifPrefs?.notification_template || `📧 *New Email*

From: {sender}
Subject: {subject}

*Summary:*
{summary}

Priority: {priority}

🔗 *View Email:* {deeplink}`;

    // Generate platform-specific messages
    const whatsappMessage = formatNotificationMessage(template, emailLog, summary, draftResponse, 'whatsapp');
    const telegramMessage = formatNotificationMessage(template, emailLog, summary, draftResponse, 'telegram');

    // Queue notifications for WhatsApp and Telegram
    await queueNotifications(task.userId, task.emailLogId, whatsappMessage, telegramMessage);

    logger.info(`Email summarization completed for ${task.emailLogId}`);
  } catch (error) {
    logger.error('Error processing email summarization:', error);
  }
}

// Queue notifications to WhatsApp and Telegram
async function queueNotifications(
  userId: string, 
  emailLogId: string, 
  whatsappMessage: string,
  telegramMessage: string
): Promise<void> {
  try {
    // Get email log for additional info needed by notification services
    const emailLogResult = await AppDataSource.query(
      'SELECT * FROM email_logs WHERE id = $1',
      [emailLogId]
    );
    
    const emailLog = emailLogResult?.[0];
    if (!emailLog) {
      logger.error(`Email log not found for notifications: ${emailLogId}`);
      return;
    }

    // Generate and save deeplink if not already present
    if (!emailLog.deeplink) {
      const provider = emailLog.provider || 'gmail';
      const messageId = emailLog.message_id;
      let deeplink = '';
      
      if (provider === 'gmail') {
        deeplink = `https://mail.google.com/mail/u/0/#inbox/${messageId}`;
      } else if (provider === 'outlook') {
        deeplink = `https://outlook.live.com/mail/0/deeplink/read/${encodeURIComponent(messageId)}`;
      } else {
        deeplink = `https://mail.google.com/mail/u/0/#inbox/${messageId}`;
      }
      
      await AppDataSource.query(
        'UPDATE email_logs SET deeplink = $1 WHERE id = $2',
        [deeplink, emailLogId]
      );
    }

    // Check for WhatsApp config
    const whatsappConfig = await AppDataSource.query(
      'SELECT id FROM whatsapp_configs WHERE user_id = $1 AND is_active = true',
      [userId]
    );

    if (whatsappConfig && whatsappConfig.length > 0) {
      // Send message with all fields needed by WhatsApp service
      const whatsappNotification = {
        type: 'send_notification',
        emailId: emailLogId,
        emailLogId: emailLogId,
        userId,
        from: emailLog.from || '',
        subject: emailLog.subject || '',
        summary: emailLog.summary || '',
        message: whatsappMessage,
        priority: emailLog.priority || 3,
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
        [userId, emailLogId, 'whatsapp', whatsappConfig[0].id, whatsappMessage, 'pending']
      );

      logger.info('WhatsApp notification queued');
    }

    // Check for Telegram config
    const telegramConfig = await AppDataSource.query(
      'SELECT id FROM telegram_configs WHERE user_id = $1 AND is_enabled = true',
      [userId]
    );

    if (telegramConfig && telegramConfig.length > 0) {
      // Send message format expected by Telegram service
      const telegramNotification = {
        userId,
        emailLogId: emailLogId,
        message: telegramMessage,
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
        [userId, emailLogId, 'telegram', telegramConfig[0].id, telegramMessage, 'pending']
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
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://admin:admin@localhost:5672');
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
        } catch (error: any) {
          logger.error('Error processing message:', error);
          
          // Don't requeue if it's an authentication/API key error - it won't succeed on retry
          const isAuthError = error?.status === 401 || 
                              error?.message?.includes('API key') ||
                              error?.message?.includes('authentication') ||
                              error?.message?.includes('apiKey');
          
          if (isAuthError) {
            logger.error('Authentication error - message will not be requeued');
            // Update email status to 'error' so it's not stuck in pending
            try {
              const task: EmailSummarizationTask = JSON.parse(msg.content.toString());
              await AppDataSource.query(
                'UPDATE email_logs SET status = $1, processed_at = CURRENT_TIMESTAMP WHERE id = $2',
                ['error', task.emailLogId]
              );
            } catch (updateError) {
              logger.error('Failed to update email status:', updateError);
            }
            rabbitChannel.ack(msg); // Acknowledge to remove from queue
          } else {
            rabbitChannel.nack(msg, false, true); // Requeue for transient errors
          }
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
