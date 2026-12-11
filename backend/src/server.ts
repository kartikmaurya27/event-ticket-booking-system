import 'dotenv/config';
import path from 'node:path';
import { createApp } from './app';
import { seedDatabase } from './db/seed';

const PORT = Number(process.env.PORT) || 4000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/database.sqlite');
const JWT_SECRET = process.env.JWT_SECRET || 'dev-event-booking-jwt-secret-change-in-prod';
const ADMIN_INVITE_CODE = process.env.ADMIN_INVITE_CODE || 'EVENTBOOK-ADMIN-2026';

async function startServer(): Promise<void> {
  const { app, db } = createApp({
    dbPath: DB_PATH,
    jwtSecret: JWT_SECRET,
    adminInviteCode: ADMIN_INVITE_CODE,
  });

  await seedDatabase(db);

  app.listen(PORT, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
