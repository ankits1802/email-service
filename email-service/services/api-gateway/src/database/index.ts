import AppDataSource from './connection';
import { logger } from '../utils/logger';

export { AppDataSource };

export class DatabaseConnection {
  static async initialize(): Promise<void> {
    try {
      await AppDataSource.initialize();
      logger.info('Database connection established');
    } catch (error) {
      logger.error('Error connecting to database:', error);
      throw error;
    }
  }

  static async close(): Promise<void> {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      logger.info('Database connection closed');
    }
  }
}
