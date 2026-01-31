import { Router, Request, Response } from 'express';
import { AppDataSource } from '../database';
import { RedisClient } from '../utils/redis';

const router = Router();

// @route   GET /health
// @desc    Health check endpoint
// @access  Public
router.get('/', async (req: Request, res: Response) => {
  const health = {
    uptime: process.uptime(),
    timestamp: Date.now(),
    status: 'OK',
    services: {
      database: 'unknown',
      redis: 'unknown',
    },
  };

  try {
    // Check database
    if (AppDataSource.isInitialized) {
      await AppDataSource.query('SELECT 1');
      health.services.database = 'connected';
    } else {
      health.services.database = 'disconnected';
    }
  } catch (error) {
    health.services.database = 'error';
    health.status = 'DEGRADED';
  }

  try {
    // Check Redis
    await RedisClient.get('health-check');
    health.services.redis = 'connected';
  } catch (error) {
    health.services.redis = 'error';
    health.status = 'DEGRADED';
  }

  const statusCode = health.status === 'OK' ? 200 : 503;
  res.status(statusCode).json(health);
});

export default router;
