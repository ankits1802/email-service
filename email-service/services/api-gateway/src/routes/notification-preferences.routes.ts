// @ts-nocheck
import express from 'express';
import { AppDataSource } from '../database';
import { NotificationPreference } from '../entities/NotificationPreference';
import { auth } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = express.Router();

// Get notification preferences
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const notifPrefRepository = AppDataSource.getRepository(NotificationPreference);

    let prefs = await notifPrefRepository.findOne({ where: { userId } });

    if (!prefs) {
      // Create default preferences
      prefs = notifPrefRepository.create({
        userId,
        notifyOnPriorityOnly: false,
        notifyOnWhitelistOnly: false,
        minImportanceScore: 0,
        notificationTemplate: `📧 *New Email*

From: {sender}
Subject: {subject}

Summary:
{summary}

Priority: {priority}`,
        includeDraftResponse: true,
      });
      await notifPrefRepository.save(prefs);
    }

    res.json(prefs);
  } catch (error) {
    logger.error('Error fetching notification preferences:', error);
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
});

// Update notification preferences
router.put('/', auth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const {
      notifyOnPriorityOnly,
      notifyOnWhitelistOnly,
      notifyOnKeywords,
      excludeKeywords,
      minImportanceScore,
      notificationTemplate,
      includeDraftResponse,
      saveDraftToEmail,
      autoReplyEnabled,
      autoReplyDelayMinutes,
      customFields,
    } = req.body;

    const notifPrefRepository = AppDataSource.getRepository(NotificationPreference);

    let prefs = await notifPrefRepository.findOne({ where: { userId } });

    if (!prefs) {
      prefs = notifPrefRepository.create({ userId });
    }

    // Update fields
    if (typeof notifyOnPriorityOnly === 'boolean') prefs.notifyOnPriorityOnly = notifyOnPriorityOnly;
    if (typeof notifyOnWhitelistOnly === 'boolean') prefs.notifyOnWhitelistOnly = notifyOnWhitelistOnly;
    if (notifyOnKeywords) prefs.notifyOnKeywords = notifyOnKeywords;
    if (excludeKeywords) prefs.excludeKeywords = excludeKeywords;
    if (typeof minImportanceScore === 'number') prefs.minImportanceScore = minImportanceScore;
    if (notificationTemplate) prefs.notificationTemplate = notificationTemplate;
    if (typeof includeDraftResponse === 'boolean') prefs.includeDraftResponse = includeDraftResponse;
    if (typeof saveDraftToEmail === 'boolean') prefs.saveDraftToEmail = saveDraftToEmail;
    if (typeof autoReplyEnabled === 'boolean') prefs.autoReplyEnabled = autoReplyEnabled;
    if (typeof autoReplyDelayMinutes === 'number') prefs.autoReplyDelayMinutes = autoReplyDelayMinutes;
    if (customFields) prefs.customFields = customFields;

    await notifPrefRepository.save(prefs);

    res.json({ message: 'Notification preferences updated successfully', preferences: prefs });
  } catch (error) {
    logger.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
});

// Preview notification template
router.post('/preview', auth, async (req, res) => {
  try {
    const { template } = req.body;

    if (!template) {
      return res.status(400).json({ error: 'template is required' });
    }

    // Sample data for preview
    const preview = template
      .replace('{sender}', 'john.doe@example.com')
      .replace('{subject}', 'Important: Project Update')
      .replace('{summary}', 'This is a sample summary of an important email about project updates and deadlines.')
      .replace('{priority}', '⭐⭐⭐')
      .replace('{draft}', 'Thank you for the update. I will review the project timeline and get back to you by end of day.');

    res.json({ preview });
  } catch (error) {
    logger.error('Error previewing template:', error);
    res.status(500).json({ error: 'Failed to preview template' });
  }
});

// Get template variables
router.get('/template-variables', auth, async (req, res) => {
  try {
    const variables = [
      { name: '{sender}', description: 'Email sender address' },
      { name: '{subject}', description: 'Email subject line' },
      { name: '{summary}', description: 'AI-generated email summary' },
      { name: '{priority}', description: 'Priority level (⭐ symbols)' },
      { name: '{draft}', description: 'AI-generated draft response (if enabled)' },
    ];

    res.json(variables);
  } catch (error) {
    logger.error('Error fetching template variables:', error);
    res.status(500).json({ error: 'Failed to fetch template variables' });
  }
});

export default router;
