import { DataSource } from 'typeorm';
import { config } from '../config';

// Import entities
import { User } from '../entities/User';
import { EmailAccount } from '../entities/EmailAccount';
import { WhatsAppConfig } from '../entities/WhatsAppConfig';
import { FilterRule } from '../entities/FilterRule';
import { EmailLog } from '../entities/EmailLog';
import { Notification } from '../entities/Notification';
import { AIConfig } from '../entities/AIConfig';
import { NotificationPreference } from '../entities/NotificationPreference';
import { TelegramConfig } from '../entities/TelegramConfig';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  synchronize: false,  // Changed to false to prevent auto-sync
  logging: config.nodeEnv === 'development',
  entities: [
    User, 
    EmailAccount, 
    WhatsAppConfig, 
    FilterRule, 
    EmailLog, 
    Notification,
    AIConfig,
    NotificationPreference,
    TelegramConfig,
  ],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  subscribers: [],
});

// Only default export for TypeORM CLI
export default AppDataSource;
