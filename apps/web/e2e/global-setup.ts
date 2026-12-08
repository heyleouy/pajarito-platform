import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

/** Deterministic data: reset the local database and load the synthetic seed. Never touches remote projects. */
export default function globalSetup() {
  if (process.env.E2E_SKIP_RESET === '1') return;
  const root = resolve(import.meta.dirname, '../../..');
  const db = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:55422/postgres';
  if (!/@(127\.0\.0\.1|localhost):/.test(db)) throw new Error('E2E reset refuses to run against a non-local database');
  execSync('pnpm db:reset:test', { cwd: root, stdio: 'inherit', env: { ...process.env, DATABASE_URL: db } });
}
