// @ts-nocheck
import { Router, Response, NextFunction } from 'express';
import { AppDataSource } from '../database';
import { User } from '../entities/User';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);
router.use(apiLimiter);

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', async (req, res, next) => {
  const authReq = req as AuthRequest;
  try {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: authReq.userId! },
      relations: ['emailAccounts', 'whatsappConfigs'],
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        profilePicture: user.profilePicture,
        timezone: user.timezone,
        latitude: user.latitude,
        longitude: user.longitude,
        isActive: user.isActive,
        notificationsEnabled: user.notificationsEnabled,
        preferences: user.preferences,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        emailAccounts: user.emailAccounts.map((acc) => ({
          id: acc.id,
          email: acc.email,
          provider: acc.provider,
          isActive: acc.isActive,
        })),
        hasWhatsAppConfig: user.whatsappConfigs.length > 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', validators.updateProfile, async (req, res, next) => {
  const authReq = req as AuthRequest;
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { name, timezone, latitude, longitude, notificationsEnabled, preferences } = req.body;
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: authReq.userId! },
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (name !== undefined) user.name = name;
    if (timezone !== undefined) user.timezone = timezone;
    if (latitude !== undefined) user.latitude = latitude;
    if (longitude !== undefined) user.longitude = longitude;
    if (notificationsEnabled !== undefined) user.notificationsEnabled = notificationsEnabled;
    if (preferences !== undefined) {
      user.preferences = {
        ...user.preferences,
        ...preferences,
      };
    }

    await userRepository.save(user);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        latitude: user.latitude,
        longitude: user.longitude,
        notificationsEnabled: user.notificationsEnabled,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/users/settings
// @desc    Get user settings
// @access  Private
router.get('/settings', async (req, res, next) => {
  const authReq = req as AuthRequest;
  try {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: authReq.userId! },
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    res.json({
      success: true,
      settings: {
        notificationsEnabled: user.notificationsEnabled,
        preferences: user.preferences,
        timezone: user.timezone,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/users/settings
// @desc    Update user settings
// @access  Private
router.put('/settings', validators.updateSettings, async (req, res, next) => {
  const authReq = req as AuthRequest;
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, errors.array()[0].msg);
    }

    const { notificationsEnabled, preferences } = req.body;
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: authReq.userId! },
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (notificationsEnabled !== undefined) {
      user.notificationsEnabled = notificationsEnabled;
    }

    if (preferences !== undefined) {
      user.preferences = {
        ...user.preferences,
        ...preferences,
      };
    }

    await userRepository.save(user);

    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings: {
        notificationsEnabled: user.notificationsEnabled,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/users/account
// @desc    Delete user account
// @access  Private
router.delete('/account', async (req, res, next) => {
  const authReq = req as AuthRequest;
  try {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: authReq.userId! },
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    await userRepository.remove(user);

    res.json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
