import { body, param, query, ValidationChain } from 'express-validator';

export const validators = {
  // Auth validators
  googleAuth: [
    body('code').notEmpty().withMessage('Authorization code is required'),
  ],

  // User validators
  updateProfile: [
    body('name').optional().isString().trim().isLength({ min: 1, max: 100 }),
    body('timezone').optional().isString(),
    body('latitude').optional().isFloat({ min: -90, max: 90 }),
    body('longitude').optional().isFloat({ min: -180, max: 180 }),
  ],

  updateSettings: [
    body('notificationsEnabled').optional().isBoolean(),
    body('preferences').optional().isObject(),
    body('preferences.emailCheckInterval').optional().isInt({ min: 1 }),
    body('preferences.summaryLength')
      .optional()
      .isIn(['short', 'medium', 'long']),
    body('preferences.language').optional().isString(),
    body('preferences.enableDraftResponses').optional().isBoolean(),
  ],

  // Filter validators
  createFilter: [
    body('type')
      .notEmpty()
      .isIn(['whitelist_email', 'whitelist_phrase', 'blacklist_email', 'blacklist_phrase'])
      .withMessage('Invalid filter type'),
    body('value').notEmpty().trim().withMessage('Value is required'),
    body('priority').optional().isInt({ min: 1, max: 4 }),
    body('isCaseSensitive').optional().isBoolean(),
    body('isRegex').optional().isBoolean(),
    body('description').optional().isString().trim(),
  ],

  updateFilter: [
    param('id').isUUID().withMessage('Invalid filter ID'),
    body('value').optional().trim(),
    body('isActive').optional().isBoolean(),
    body('priority').optional().isInt({ min: 1, max: 4 }),
    body('description').optional().isString().trim(),
  ],

  deleteFilter: [param('id').isUUID().withMessage('Invalid filter ID')],

  // WhatsApp validators
  createWhatsAppConfig: [
    body('accessToken').notEmpty().withMessage('Access token is required'),
    body('phoneNumberId').notEmpty().withMessage('Phone number ID is required'),
    body('businessAccountId').notEmpty().withMessage('Business account ID is required'),
    body('recipientPhoneNumber')
      .notEmpty()
      .matches(/^\+[1-9]\d{1,14}$/)
      .withMessage('Invalid phone number format'),
  ],

  updateWhatsAppConfig: [
    body('accessToken').optional().notEmpty(),
    body('phoneNumberId').optional().notEmpty(),
    body('recipientPhoneNumber')
      .optional()
      .matches(/^\+[1-9]\d{1,14}$/),
    body('deliveryEnabled').optional().isBoolean(),
    body('dailyMessageLimit').optional().isInt({ min: 1 }),
    body('controls').optional().isObject(),
  ],

  sendTestMessage: [
    body('message').optional().isString().trim().isLength({ min: 1, max: 4096 }),
  ],

  // Email validators
  listEmails: [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['pending', 'processing', 'summarized', 'filtered', 'sent', 'failed']),
  ],

  getEmail: [param('id').isUUID().withMessage('Invalid email ID')],

  generateDraft: [param('id').isUUID().withMessage('Invalid email ID')],
};
