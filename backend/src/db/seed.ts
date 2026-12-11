import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { initializeDatabase } from './database';
import { SqliteEventRepository } from '../repositories/SqliteEventRepository';
import { SqliteUserRepository } from '../repositories/SqliteUserRepository';

function daysFromNow(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Idempotently seeds default demo accounts and sample upcoming events so the
 * application is immediately usable in local development.
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const userRepo = new SqliteUserRepository(db);
  const eventRepo = new SqliteEventRepository(db);

  if (!userRepo.findByEmail('admin@eventbook.com')) {
    const passwordHash = await bcrypt.hash('Admin@123', 10);
    userRepo.create({
      name: 'EventBook Admin',
      email: 'admin@eventbook.com',
      passwordHash,
      role: 'admin',
    });
  }

  if (!userRepo.findByEmail('user@eventbook.com')) {
    const passwordHash = await bcrypt.hash('User@123', 10);
    userRepo.create({
      name: 'Alex Rivera',
      email: 'user@eventbook.com',
      passwordHash,
      role: 'user',
    });
  }

  const existingEvents = eventRepo.findAll();
  if (existingEvents.length === 0) {
    const sampleEvents = [
      {
        eventCode: 'CON-2026-01',
        name: 'Midnight Neon Synthwave Live',
        venue: 'Grand Echo Arena',
        category: 'concert',
        dateTime: daysFromNow(7, 20),
        ticketPrice: 75,
        seatsAvailable: 120,
      },
      {
        eventCode: 'CONF-2026-02',
        name: 'Full-Stack Engineering Summit',
        venue: 'Metro Convention Hall',
        category: 'conference',
        dateTime: daysFromNow(14, 9),
        ticketPrice: 199,
        seatsAvailable: 240,
      },
      {
        eventCode: 'SPT-2026-03',
        name: 'Premier League Exhibition Cup',
        venue: 'National Olympic Stadium',
        category: 'sports',
        dateTime: daysFromNow(21, 18),
        ticketPrice: 95,
        seatsAvailable: 85,
      },
      {
        eventCode: 'THT-2026-04',
        name: 'The Glass Orchestra',
        venue: 'Royal Lyric Theatre',
        category: 'theatre',
        dateTime: daysFromNow(10, 19),
        ticketPrice: 65,
        seatsAvailable: 42,
      },
      {
        eventCode: 'CON-2026-05',
        name: 'Acoustic Sunset Sessions',
        venue: 'Harbor Pavilion',
        category: 'concert',
        dateTime: daysFromNow(30, 17),
        ticketPrice: 45,
        seatsAvailable: 0,
      },
      {
        eventCode: 'CONF-2026-06',
        name: 'AI & Distributed Systems Forum',
        venue: 'Tech Hub Auditorium',
        category: 'conference',
        dateTime: daysFromNow(45, 10),
        ticketPrice: 149,
        seatsAvailable: 60,
      },
    ];

    for (const evt of sampleEvents) {
      eventRepo.create(evt);
    }
  }
}

if (require.main === module) {
  const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/database.sqlite');
  const db = initializeDatabase(dbPath);
  seedDatabase(db)
    .then(() => {
      console.log(`Database seeded successfully at ${dbPath}`);
      db.close();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      db.close();
      process.exit(1);
    });
}
