import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../src/app';

export interface TestContext {
  app: ReturnType<typeof createApp>['app'];
  close: () => void;
  dbPath: string;
}

export function createTestContext(): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const { app, db } = createApp({
    dbPath,
    jwtSecret: 'test-jwt-secret-for-unit-tests',
    adminInviteCode: 'TEST-ADMIN-SECRET',
  });

  return {
    app,
    dbPath,
    close: () => {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}
