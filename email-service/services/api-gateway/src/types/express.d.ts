import { User as AppUser } from '../entities/User';

declare global {
  namespace Express {
    interface User extends AppUser {}
    interface Request {
      user?: AppUser;
      userId?: string;
    }
  }
}

export {};
