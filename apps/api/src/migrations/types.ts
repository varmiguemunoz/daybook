import type mongoose from 'mongoose';

export type Database = NonNullable<typeof mongoose.connection.db>;

export interface Migration {
  id: string;
  description: string;
  up: (db: Database) => Promise<void>;
}
