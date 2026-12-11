import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { AuthController } from './controllers/AuthController';
import { initializeDatabase } from './db/database';
import { errorHandler } from './middleware/errorHandler';
import { SqliteUserRepository } from './repositories/SqliteUserRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { AuthService } from './services/AuthService';

export interface AppConfig {
  dbPath: string;
  jwtSecret: string;
  adminInviteCode?: string;
}

export interface AppContext {
  app: Express;
  db: DatabaseSync;
}

/**
 * Composition root creating and wiring the Express application with its SQLite
 * database, repositories, services, controllers, and middleware.
 */
export function createApp(config: AppConfig): AppContext {
  const db = initializeDatabase(config.dbPath);

  const userRepository = new SqliteUserRepository(db);
  const authService = new AuthService(userRepository, config.jwtSecret, config.adminInviteCode);
  const authController = new AuthController(authService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));

  app.use(errorHandler);

  return { app, db };
}
