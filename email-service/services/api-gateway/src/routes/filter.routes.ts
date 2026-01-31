// @ts-nocheck
import { Router } from 'express';
import { AppDataSource } from '../database';
import { FilterRule, FilterType, FilterPriority } from '../entities/FilterRule';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);
router.use(apiLimiter);

// @route   GET /api/filters
// @desc    Get all filter rules for user
// @access  Private
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const filterRepository = AppDataSource.getRepository(FilterRule);
    const filters = await filterRepository.find({
      where: { userId: req.userId! },
      order: { priority: 'ASC', createdAt: 'DESC' },
    });

    // Group by type
    const grouped = {
      whitelistEmails: filters.filter((f) => f.type === FilterType.WHITELIST_EMAIL),
      whitelistPhrases: filters.filter((f) => f.type === FilterType.WHITELIST_PHRASE),
      blacklistEmails: filters.filter((f) => f.type === FilterType.BLACKLIST_EMAIL),
      blacklistPhrases: filters.filter((f) => f.type === FilterType.BLACKLIST_PHRASE),
    };

    res.json({
      success: true,
      filters: grouped,
      total: filters.length,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/filters
// @desc    Create new filter rule
// @access  Private
router.post('/', validators.createFilter, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { type, value, priority, isCaseSensitive, isRegex, description } = req.body;
    const filterRepository = AppDataSource.getRepository(FilterRule);

    // Check for duplicates
    const existing = await filterRepository.findOne({
      where: {
        userId: req.userId!,
        type,
        value,
      },
    });

    if (existing) {
      throw new ApiError(409, 'Filter with this value already exists');
    }

    // Determine priority based on type if not provided
    let filterPriority = priority;
    if (!filterPriority) {
      switch (type) {
        case FilterType.WHITELIST_PHRASE:
          filterPriority = FilterPriority.HIGHEST;
          break;
        case FilterType.WHITELIST_EMAIL:
          filterPriority = FilterPriority.HIGH;
          break;
        case FilterType.BLACKLIST_PHRASE:
          filterPriority = FilterPriority.MEDIUM;
          break;
        case FilterType.BLACKLIST_EMAIL:
          filterPriority = FilterPriority.LOW;
          break;
        default:
          filterPriority = FilterPriority.MEDIUM;
      }
    }

    const filter = filterRepository.create({
      userId: req.userId!,
      type,
      value,
      priority: filterPriority,
      isCaseSensitive: isCaseSensitive || false,
      isRegex: isRegex || false,
      description,
    });

    await filterRepository.save(filter);

    res.status(201).json({
      success: true,
      message: 'Filter created successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/filters/:id
// @desc    Update filter rule
// @access  Private
router.put('/:id', validators.updateFilter, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { id } = req.params;
    const { value, isActive, priority, description } = req.body;
    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = await filterRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!filter) {
      throw new ApiError(404, 'Filter not found');
    }

    if (value !== undefined) filter.value = value;
    if (isActive !== undefined) filter.isActive = isActive;
    if (priority !== undefined) filter.priority = priority;
    if (description !== undefined) filter.description = description;

    await filterRepository.save(filter);

    res.json({
      success: true,
      message: 'Filter updated successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/filters/:id
// @desc    Delete filter rule
// @access  Private
router.delete('/:id', validators.deleteFilter, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { id } = req.params;
    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = await filterRepository.findOne({
      where: { id, userId: req.userId! },
    });

    if (!filter) {
      throw new ApiError(404, 'Filter not found');
    }

    await filterRepository.remove(filter);

    res.json({
      success: true,
      message: 'Filter deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/filters/whitelist/emails
// @desc    Add whitelisted email (convenience endpoint)
// @access  Private
router.post('/whitelist/emails', async (req: AuthRequest, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      throw new ApiError(400, 'Email is required');
    }

    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = filterRepository.create({
      userId: req.userId!,
      type: FilterType.WHITELIST_EMAIL,
      value: email.toLowerCase(),
      priority: FilterPriority.HIGH,
    });

    await filterRepository.save(filter);

    res.status(201).json({
      success: true,
      message: 'Email whitelisted successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/filters/whitelist/phrases
// @desc    Add whitelisted phrase (convenience endpoint)
// @access  Private
router.post('/whitelist/phrases', async (req: AuthRequest, res, next) => {
  try {
    const { phrase } = req.body;
    if (!phrase) {
      throw new ApiError(400, 'Phrase is required');
    }

    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = filterRepository.create({
      userId: req.userId!,
      type: FilterType.WHITELIST_PHRASE,
      value: phrase,
      priority: FilterPriority.HIGHEST,
    });

    await filterRepository.save(filter);

    res.status(201).json({
      success: true,
      message: 'Phrase whitelisted successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/filters/blacklist/emails
// @desc    Add blacklisted email (convenience endpoint)
// @access  Private
router.post('/blacklist/emails', async (req: AuthRequest, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      throw new ApiError(400, 'Email is required');
    }

    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = filterRepository.create({
      userId: req.userId!,
      type: FilterType.BLACKLIST_EMAIL,
      value: email.toLowerCase(),
      priority: FilterPriority.LOW,
    });

    await filterRepository.save(filter);

    res.status(201).json({
      success: true,
      message: 'Email blacklisted successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/filters/blacklist/phrases
// @desc    Add blacklisted phrase (convenience endpoint)
// @access  Private
router.post('/blacklist/phrases', async (req: AuthRequest, res, next) => {
  try {
    const { phrase } = req.body;
    if (!phrase) {
      throw new ApiError(400, 'Phrase is required');
    }

    const filterRepository = AppDataSource.getRepository(FilterRule);

    const filter = filterRepository.create({
      userId: req.userId!,
      type: FilterType.BLACKLIST_PHRASE,
      value: phrase,
      priority: FilterPriority.MEDIUM,
    });

    await filterRepository.save(filter);

    res.status(201).json({
      success: true,
      message: 'Phrase blacklisted successfully',
      filter,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
