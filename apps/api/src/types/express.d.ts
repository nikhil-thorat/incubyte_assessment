import type { PublicUser } from '../services/auth-service.js';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      user?: PublicUser;
    }
  }
}

export {};
