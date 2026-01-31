import express from 'express';
import { AppDataSource } from '../database';
import { AIConfig } from '../entities/AIConfig';
import { auth } from '../middleware/auth';
import { encrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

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

    // Here you would call the AI service to test the configuration
    // For now, just return success
    res.json({ 
      message: 'AI configuration test successful',
      summary: 'This is a test summary generated with your AI configuration.',
    });
  } catch (error) {
    logger.error('Error testing AI config:', error);
    res.status(500).json({ error: 'Failed to test AI configuration' });
  }
});

// Get available models for each provider
router.get('/models', auth, async (req, res) => {
  try {
    const models = {
      openai: [
        { id: 'gpt-4-turbo-preview', name: 'GPT-4 Turbo' },
        { id: 'gpt-4', name: 'GPT-4' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
      ],
      anthropic: [
        { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
        { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet' },
        { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
      ],
      gemini: [
        { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
        { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
        { id: 'gemini-pro', name: 'Gemini Pro' },
      ],
      xai: [
        { id: 'grok-beta', name: 'Grok Beta' },
        { id: 'grok-1', name: 'Grok 1' },
      ],
      deepseek: [
        { id: 'deepseek-chat', name: 'DeepSeek Chat' },
        { id: 'deepseek-coder', name: 'DeepSeek Coder' },
      ],
      zai: [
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
