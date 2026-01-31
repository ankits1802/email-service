import { Router } from 'express';
import { google } from 'googleapis';
import { config } from '../config';
import { AppDataSource } from '../database';
import { User } from '../entities/User';
import { EmailAccount, EmailProvider } from '../entities/EmailAccount';
import { generateToken } from '../utils/jwt';
import { encrypt } from '../utils/encryption';
import { ApiError } from '../middleware/errorHandler';
import { authLimiter } from '../middleware/rateLimiter';
import { validators } from '../middleware/validators';
import { validationResult } from 'express-validator';

const router = Router();

const oauth2Client = new google.auth.OAuth2(
  config.google.clientId,
  config.google.clientSecret,
  config.google.redirectUri
);

// @route   GET /api/auth/google
// @desc    Get Google OAuth URL
// @access  Public
router.get('/google', authLimiter, (req, res) => {
  const scopes = [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.modify',
  ];

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent',
  });

  res.json({ authUrl: url });
});

// @route   GET /api/auth/google/callback
// @desc    Handle Google OAuth callback redirect (from Google)
// @access  Public
router.get('/google/callback', (req, res) => {
  const { code, error } = req.query;
  
  if (error) {
    // Redirect to frontend with error
    return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent(error as string)}`);
  }
  
  if (!code) {
    return res.redirect(`${config.frontendUrl}/login?error=no_code`);
  }
  
  // Redirect to frontend with the authorization code
  res.redirect(`${config.frontendUrl}/login?code=${encodeURIComponent(code as string)}`);
});

// @route   POST /api/auth/google/callback
// @desc    Handle Google OAuth callback (from frontend with code)
// @access  Public
router.post('/google/callback', authLimiter, async (req, res, next) => {
  try {
    const { code } = req.body;

    if (!code) {
      throw new ApiError(400, 'Authorization code is required');
    }

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user info
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();

    if (!userInfo.email) {
      throw new ApiError(400, 'Could not retrieve email from Google');
    }

    const userRepository = AppDataSource.getRepository(User);
    const emailAccountRepository = AppDataSource.getRepository(EmailAccount);

    // Find user by googleId OR by email (handles case where user exists with same email)
    let user = await userRepository.findOne({
      where: { googleId: userInfo.id! },
    });

    // If no user found by googleId, check if user exists with same email
    if (!user) {
      user = await userRepository.findOne({
        where: { email: userInfo.email },
      });
    }

    if (!user) {
      // Create new user
      user = userRepository.create({
        email: userInfo.email,
        name: userInfo.name || '',
        profilePicture: userInfo.picture || '',
        googleId: userInfo.id!,
        googleAccessToken: encrypt(tokens.access_token!),
        googleRefreshToken: tokens.refresh_token
          ? encrypt(tokens.refresh_token)
          : null,
        lastLoginAt: new Date(),
      });
      await userRepository.save(user);

      // Create email account
      const emailAccount = emailAccountRepository.create({
        userId: user.id,
        provider: EmailProvider.GMAIL,
        email: userInfo.email,
        accessToken: encrypt(tokens.access_token!),
        refreshToken: tokens.refresh_token
          ? encrypt(tokens.refresh_token)
          : null,
        tokenExpiresAt: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null,
      });
      await emailAccountRepository.save(emailAccount);
    } else {
      // Update existing user (including googleId if user was found by email)
      user.googleId = userInfo.id!;
      user.name = userInfo.name || user.name;
      user.profilePicture = userInfo.picture || user.profilePicture;
      user.googleAccessToken = encrypt(tokens.access_token!);
      if (tokens.refresh_token) {
        user.googleRefreshToken = encrypt(tokens.refresh_token);
      }
      user.lastLoginAt = new Date();
      await userRepository.save(user);

      // Update email account
      const emailAccount = await emailAccountRepository.findOne({
        where: { userId: user.id, email: userInfo.email },
      });

      if (emailAccount) {
        emailAccount.accessToken = encrypt(tokens.access_token!);
        if (tokens.refresh_token) {
          emailAccount.refreshToken = encrypt(tokens.refresh_token);
        }
        emailAccount.tokenExpiresAt = tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null;
        await emailAccountRepository.save(emailAccount);
      }
    }

    // Generate JWT
    const jwtToken = generateToken({
      userId: user.id,
      email: user.email,
    });

    res.json({
      success: true,
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public
router.post('/refresh', async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      throw new ApiError(400, 'Refresh token is required');
    }

    const decoded = generateToken({ userId: token, email: '' });
    
    res.json({ success: true, token: decoded });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Public
router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
