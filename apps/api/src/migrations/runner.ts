import { hostname } from 'node:os';
import { log } from '../shared/log';
import { MIGRATIONS } from './index';
import type { Database, Migration } from './types';

const LOCK_ID = 'migrations';
const LOCK_TTL_MS = 10 * 60_000;
const WAIT_STEP_MS = 2_000;
const WAIT_LIMIT_MS = 5 * 60_000;

interface LockDocument {
  _id: string;
  owner: string;
  expiresAt: number;
}

interface AppliedDocument {
  _id: string;
  appliedAt: number;
  durationMs: number;
}

const owner = `${hostname()}:${process.pid}`;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

async function tryLock(db: Database): Promise<boolean> {
  const now = Date.now();
  try {
    await db
      .collection<LockDocument>('migration_lock')
      .findOneAndUpdate({ _id: LOCK_ID, expiresAt: { $lt: now } }, { $set: { owner, expiresAt: now + LOCK_TTL_MS } }, { upsert: true });
    return true;
  } catch (error) {
    if (isDuplicateKey(error)) return false;
    throw error;
  }
}

async function acquireLock(db: Database): Promise<void> {
  const deadline = Date.now() + WAIT_LIMIT_MS;
  while (!(await tryLock(db))) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for another instance to finish migrations');
    log('info', 'waiting for migrations running elsewhere');
    await sleep(WAIT_STEP_MS);
  }
}

async function releaseLock(db: Database): Promise<void> {
  await db.collection<LockDocument>('migration_lock').deleteOne({ _id: LOCK_ID, owner });
}

async function appliedIds(db: Database): Promise<Set<string>> {
  const applied = await db
    .collection<AppliedDocument>('migrations')
    .find({}, { projection: { _id: 1 } })
    .toArray();
  return new Set(applied.map(entry => entry._id));
}

export async function pendingMigrations(db: Database): Promise<Migration[]> {
  const applied = await appliedIds(db);
  return MIGRATIONS.filter(migration => !applied.has(migration.id));
}

async function apply(db: Database, migration: Migration): Promise<void> {
  const started = Date.now();
  log('info', 'migration started', { id: migration.id });
  await migration.up(db);
  const durationMs = Date.now() - started;
  await db.collection<AppliedDocument>('migrations').insertOne({ _id: migration.id, appliedAt: Date.now(), durationMs });
  log('info', 'migration applied', { id: migration.id, durationMs });
}

export async function runMigrations(db: Database): Promise<number> {
  await acquireLock(db);
  try {
    const pending = await pendingMigrations(db);
    for (const migration of pending) await apply(db, migration);
    return pending.length;
  } finally {
    await releaseLock(db);
  }
}
