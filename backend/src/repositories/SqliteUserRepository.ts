import { DatabaseSync } from 'node:sqlite';
import { IUserRepository, User, UserRole } from '../types/models';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

/**
 * SQLite persistence implementation for user records.
 */
export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE LOWER(email) = LOWER(?)'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  create(input: { name: string; email: string; passwordHash: string; role: UserRole }): User {
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(input.name, input.email, input.passwordHash, input.role, createdAt);
    const id = Number(result.lastInsertRowid);

    return {
      id,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt,
    };
  }
}
