import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { DatabaseConnection } from './database';
import { RedisClient } from './utils/redis';
import { RabbitMQConnection } from './utils/rabbitmq';

// Routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import filterRoutes from './routes/filter.routes';
import whatsappRoutes from './routes/whatsapp.routes';
import emailRoutes from './routes/email.routes';
import healthRoutes from './routes/health.routes';
import aiConfigRoutes from './routes/ai-config.routes';
import notificationPreferencesRoutes from './routes/notification-preferences.routes';
import telegramRoutes from './routes/telegram.routes';
import emailAccountsRoutes from './routes/email-accounts.routes';

class Application {
  public app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = config.port;
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security - configure helmet for development compatibility
    this.app.use(helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: config.nodeEnv === 'production' ? undefined : false,
    }));
    
    // CORS configuration - allow multiple origins in development
    const allowedOrigins = [
      config.frontendUrl,
      'http://localhost:3001',
      'http://127.0.0.1:3001',
      'http://localhost:3000',
    ].filter(Boolean);
    
    this.app.use(cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.includes(origin) || config.nodeEnv === 'development') {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));

    // Parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Compression
    this.app.use(compression());

    // Logging
    this.app.use(requestLogger);
  }

  private initializeRoutes(): void {
    // Root route
    this.app.get('/', (req, res) => {
      res.json({
        name: 'EmailFlow API Gateway',
        version: '1.0.0',
        status: 'running',
        health: '/health',
        docs: '/api/docs'
      });
    });

    this.app.use('/health', healthRoutes);
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/users', userRoutes);
    this.app.use('/api/filters', filterRoutes);
    this.app.use('/api/whatsapp', whatsappRoutes);
    this.app.use('/api/emails', emailRoutes);
    this.app.use('/api/ai-config', aiConfigRoutes);
    this.app.use('/api/notification-preferences', notificationPreferencesRoutes);
    this.app.use('/api/telegram', telegramRoutes);
    this.app.use('/api/email-accounts', emailAccountsRoutes);

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({ error: 'Route not found' });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Initialize Database
      logger.info('Connecting to database...');
      await DatabaseConnection.initialize();
      logger.info('Database connected successfully');

      // Initialize Redis
      logger.info('Connecting to Redis...');
      await RedisClient.connect();
      logger.info('Redis connected successfully');

      // Initialize RabbitMQ
      logger.info('Connecting to RabbitMQ...');
      await RabbitMQConnection.connect();
      logger.info('RabbitMQ connected successfully');

      // Start server
      this.app.listen(this.port, () => {
        logger.info(`🚀 API Gateway running on port ${this.port}`);
        logger.info(`Environment: ${config.nodeEnv}`);
      });
    } catch (error) {
      logger.error('Failed to start application:', error);
      process.exit(1);
    }
  }

  public async shutdown(): Promise<void> {
    logger.info('Shutting down application...');
    
    try {
      await DatabaseConnection.close();
      await RedisClient.disconnect();
      await RabbitMQConnection.close();
      logger.info('Application shut down successfully');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  }
}

const application = new Application();

// Start application
application.start();

// Graceful shutdown
process.on('SIGTERM', () => application.shutdown());
process.on('SIGINT', () => application.shutdown());

export default application.app;
