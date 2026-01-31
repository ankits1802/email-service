// @ts-nocheck
import express from 'express';
import { AppDataSource } from '../database';
import { AIConfig } from '../entities/AIConfig';
import { auth } from '../middleware/auth';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = express.Router();

// Get AI configuration
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const aiConfigRepository = AppDataSource.getRepository(AIConfig);

    let config = await aiConfigRepository.findOne({ where: { userId } });

    if (!config) {
      // Create default config
      config = aiConfigRepository.create({
        userId,
        provider: 'openai',
        model: 'gpt-4-turbo-preview',
        useDefaultKey: true,
        systemPrompt: 'You are a helpful email assistant that creates concise, professional summaries and draft responses.',
        userMessageTemplate: 'Summarize this email concisely:\n\nFrom: {sender}\nSubject: {subject}\n\nContent:\n{email_content}',
        temperature: 0.7,
        maxTokens: 500,
      });
      await aiConfigRepository.save(config);
    }

    // Don't send API keys to client - mask them if they exist
    const response = {
      ...config,
      openaiApiKey: config.openaiApiKey ? '***hidden***' : undefined,
      anthropicApiKey: config.anthropicApiKey ? '***hidden***' : undefined,
      geminiApiKey: config.geminiApiKey ? '***hidden***' : undefined,
      xaiApiKey: config.xaiApiKey ? '***hidden***' : undefined,
      deepseekApiKey: config.deepseekApiKey ? '***hidden***' : undefined,
      zaiApiKey: config.zaiApiKey ? '***hidden***' : undefined,
    };

    res.json(response);
  } catch (error) {
    logger.error('Error fetching AI config:', error);
    res.status(500).json({ error: 'Failed to fetch AI configuration' });
  }
});

// Update AI configuration
router.put('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const {
      provider,
      model,
      openaiApiKey,
      anthropicApiKey,
      geminiApiKey,
      xaiApiKey,
      deepseekApiKey,
      zaiApiKey,
      useDefaultKey,
      systemPrompt,
      userMessageTemplate,
      temperature,
      maxTokens,
      topP,
      frequencyPenalty,
      presencePenalty,
      stopSequences,
      summaryLength,
      summaryTemplate,
      replyTemplate,
      notificationTemplate,
    } = req.body;

    const aiConfigRepository = AppDataSource.getRepository(AIConfig);

    let config = await aiConfigRepository.findOne({ where: { userId } });

    if (!config) {
      config = aiConfigRepository.create({ userId });
    }

    // Update fields
    if (provider) config.provider = provider;
    if (model) config.model = model;
    
    // Update individual API keys (encrypt if provided and not the hidden placeholder)
    if (openaiApiKey && openaiApiKey !== '***hidden***') {
      config.openaiApiKey = encrypt(openaiApiKey);
    }
    if (anthropicApiKey && anthropicApiKey !== '***hidden***') {
      config.anthropicApiKey = encrypt(anthropicApiKey);
    }
    if (geminiApiKey && geminiApiKey !== '***hidden***') {
      config.geminiApiKey = encrypt(geminiApiKey);
    }
    if (xaiApiKey && xaiApiKey !== '***hidden***') {
      config.xaiApiKey = encrypt(xaiApiKey);
    }
    if (deepseekApiKey && deepseekApiKey !== '***hidden***') {
      config.deepseekApiKey = encrypt(deepseekApiKey);
    }
    if (zaiApiKey && zaiApiKey !== '***hidden***') {
      config.zaiApiKey = encrypt(zaiApiKey);
    }
    
    if (typeof useDefaultKey === 'boolean') {
      config.useDefaultKey = useDefaultKey;
    }
    
    if (systemPrompt) {
      config.systemPrompt = systemPrompt;
      config.refinedSystemPrompt = undefined; // Reset refined version
    }
    if (userMessageTemplate) {
      config.userMessageTemplate = userMessageTemplate;
      config.refinedUserTemplate = undefined; // Reset refined version
    }
    if (typeof temperature === 'number') config.temperature = temperature;
    if (typeof maxTokens === 'number') config.maxTokens = maxTokens;
    if (typeof topP === 'number') config.topP = topP;
    if (typeof frequencyPenalty === 'number') config.frequencyPenalty = frequencyPenalty;
    if (typeof presencePenalty === 'number') config.presencePenalty = presencePenalty;
    if (stopSequences !== undefined) config.stopSequences = stopSequences;
    if (summaryLength) config.summaryLength = summaryLength;
    if (summaryTemplate) config.summaryTemplate = summaryTemplate;
    if (replyTemplate) config.replyTemplate = replyTemplate;
    if (notificationTemplate) config.notificationTemplate = notificationTemplate;

    await aiConfigRepository.save(config);

    const response = {
      ...config,
      openaiApiKey: config.openaiApiKey ? '***hidden***' : undefined,
      anthropicApiKey: config.anthropicApiKey ? '***hidden***' : undefined,
      geminiApiKey: config.geminiApiKey ? '***hidden***' : undefined,
      xaiApiKey: config.xaiApiKey ? '***hidden***' : undefined,
      deepseekApiKey: config.deepseekApiKey ? '***hidden***' : undefined,
      zaiApiKey: config.zaiApiKey ? '***hidden***' : undefined,
    };

    res.json({ message: 'AI configuration updated successfully', config: response });
  } catch (error) {
    logger.error('Error updating AI config:', error);
    res.status(500).json({ error: 'Failed to update AI configuration' });
  }
});

// Test AI configuration
router.post('/test', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { testContent } = req.body;

    if (!testContent) {
      return res.status(400).json({ error: 'testContent is required' });
    }

    const aiConfigRepository = AppDataSource.getRepository(AIConfig);
    const config = await aiConfigRepository.findOne({ where: { userId } });

    if (!config) {
      return res.status(404).json({ error: 'AI configuration not found. Please save your configuration first.' });
    }

    // Get the appropriate API key
    let apiKey: string | null = null;
    let useDefaultKey = config.useDefaultKey;

    switch (config.provider) {
      case 'openai':
        apiKey = config.openaiApiKey ? decrypt(config.openaiApiKey) : process.env.OPENAI_API_KEY || null;
        break;
      case 'anthropic':
        apiKey = config.anthropicApiKey ? decrypt(config.anthropicApiKey) : process.env.ANTHROPIC_API_KEY || null;
        break;
      case 'gemini':
        apiKey = config.geminiApiKey ? decrypt(config.geminiApiKey) : process.env.GEMINI_API_KEY || null;
        break;
      case 'xai':
        apiKey = config.xaiApiKey ? decrypt(config.xaiApiKey) : process.env.XAI_API_KEY || null;
        break;
      case 'deepseek':
        apiKey = config.deepseekApiKey ? decrypt(config.deepseekApiKey) : process.env.DEEPSEEK_API_KEY || null;
        break;
      case 'zai':
        apiKey = config.zaiApiKey ? decrypt(config.zaiApiKey) : process.env.ZAI_API_KEY || null;
        break;
    }

    if (!apiKey) {
      return res.status(400).json({ 
        error: `No API key configured for ${config.provider}. Please add your ${config.provider.toUpperCase()} API key or enable "Use Default Key".` 
      });
    }

    const systemPrompt = config.systemPrompt || 'You are a helpful email assistant that creates concise, professional summaries.';
    const userMessage = `Summarize this email concisely:\n\nFrom: test@example.com\nSubject: Test Email\n\nContent:\n${testContent}`;

    let summary: string;

    // Call the appropriate AI provider
    if (config.provider === 'openai') {
      const client = new OpenAI({ apiKey });
      const response = await client.chat.completions.create({
        model: config.model || 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 500,
      });
      summary = response.choices[0].message.content || 'Unable to generate summary';
    } 
    else if (config.provider === 'anthropic') {
      try {
        const client = new Anthropic({ apiKey });
        const response = await client.messages.create({
          model: config.model || 'claude-sonnet-4-20250514',
          max_tokens: config.maxTokens || 500,
          system: systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        });
        summary = response.content[0].type === 'text' ? response.content[0].text : 'Unable to generate summary';
      } catch (anthropicError: any) {
        logger.error('Anthropic API error:', anthropicError);
        throw new Error(`Anthropic API error: ${anthropicError.message}`);
      }
    } 
    else if (config.provider === 'gemini') {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: config.model || 'gemini-pro' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userMessage}` }] }],
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxTokens || 500,
        },
      });
      const response = await result.response;
      summary = response.text() || 'Unable to generate summary';
    } 
    else if (config.provider === 'xai') {
      const client = new OpenAI({ apiKey, baseURL: 'https://api.x.ai/v1' });
      const response = await client.chat.completions.create({
        model: config.model || 'grok-beta',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 500,
      });
      summary = response.choices[0].message.content || 'Unable to generate summary';
    } 
    else if (config.provider === 'deepseek') {
      const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' });
      const response = await client.chat.completions.create({
        model: config.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 500,
      });
      summary = response.choices[0].message.content || 'Unable to generate summary';
    } 
    else if (config.provider === 'zai') {
      const zaiBaseUrl = process.env.ZAI_API_URL || 'https://api.z.ai/v1';
      const client = new OpenAI({ apiKey, baseURL: zaiBaseUrl });
      const response = await client.chat.completions.create({
        model: config.model || 'z-1',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 500,
      });
      summary = response.choices[0].message.content || 'Unable to generate summary';
    } 
    else {
      return res.status(400).json({ error: `Unsupported AI provider: ${config.provider}` });
    }

    logger.info(`AI test successful for user ${userId} with provider ${config.provider}`);

    res.json({ 
      message: 'AI configuration test successful',
      summary,
      provider: config.provider,
      model: config.model,
    });
  } catch (error: any) {
    logger.error('Error testing AI config:', error);
    
    // Provide more specific error messages
    if (error.status === 401 || error.message?.includes('Incorrect API key')) {
      return res.status(400).json({ error: 'Invalid API key. Please check your API key and try again.' });
    }
    if (error.status === 429) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    }
    if (error.message?.includes('model')) {
      return res.status(400).json({ error: `Invalid model: ${error.message}` });
    }
    
    res.status(500).json({ error: error.message || 'Failed to test AI configuration' });
  }
});

// Get available models for each provider
router.get('/models', auth, async (req, res) => {
  try {
    const models = {
      openai: [
        { id: 'gpt-4o', name: 'GPT-4o (Latest)' },
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
        { id: 'gpt-4-turbo-preview', name: 'GPT-4 Turbo' },
        { id: 'gpt-4', name: 'GPT-4' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
        { id: 'o1-preview', name: 'o1 Preview (Reasoning)' },
        { id: 'o1-mini', name: 'o1 Mini (Reasoning)' },
      ],
      anthropic: [
        { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4' },
        { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
        { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
        { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet' },
        { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
        { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
      ],
      gemini: [
        { id: 'gemini-2.5-pro-preview-06-05', name: 'Gemini 2.5 Pro Preview' },
        { id: 'gemini-2.5-flash-preview-05-20', name: 'Gemini 2.5 Flash Preview' },
        { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
        { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
        { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
        { id: 'gemini-pro', name: 'Gemini Pro' },
      ],
      xai: [
        { id: 'grok-3', name: 'Grok 3' },
        { id: 'grok-3-mini', name: 'Grok 3 Mini' },
        { id: 'grok-2', name: 'Grok 2' },
        { id: 'grok-beta', name: 'Grok Beta' },
      ],
      deepseek: [
        { id: 'deepseek-chat', name: 'DeepSeek Chat' },
        { id: 'deepseek-coder', name: 'DeepSeek Coder' },
        { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner (R1)' },
      ],
      zai: [
        { id: 'z-3', name: 'Z.ai Model 3' },
        { id: 'z-2', name: 'Z.ai Model 2' },
        { id: 'z-1', name: 'Z.ai Model 1' },
      ],
    };

    res.json(models);
  } catch (error) {
    logger.error('Error fetching models:', error);
    res.status(500).json({ error: 'Failed to fetch models' });
  }
});

export default router;
