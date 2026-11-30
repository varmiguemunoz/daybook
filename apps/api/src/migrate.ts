import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from './adapters/mongo/connection';
import { pendingMigrations, runMigrations } from './migrations/runner';
import { log } from './shared/log';

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required to run migrations');
  await connectDatabase(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('The database connection is not open');

  if (process.argv.includes('--status')) {
    const pending = await pendingMigrations(db);
    log('info', 'migration status', { pending: pending.map(migration => migration.id) });
  } else {
    const applied = await runMigrations(db);
    log('info', 'migrations finished', { applied });
  }
  await disconnectDatabase();
}

main().catch(async error => {
  log('error', 'migrations failed', { error: error instanceof Error ? error.message : String(error) });
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
