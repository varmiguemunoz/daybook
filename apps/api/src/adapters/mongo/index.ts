import mongoose from 'mongoose';
import type { Repositories } from '../../ports/repositories';
import { runMigrations } from '../../migrations/runner';
import { connectDatabase, databaseReady, disconnectDatabase } from './connection';
import { MongoActivityRepository, MongoMemberRepository, MongoWorkspaceRepository } from './support-repositories';
import { MongoCommentRepository, MongoLabelRepository, MongoNotificationRepository, MongoTeamRepository } from './extra-repositories';
import { MongoTaskRepository } from './task-repository';
import { MongoFolderRepository, MongoNoteRepository } from './notes-repositories';

export interface MongoRepositories extends Repositories {
  close: () => Promise<void>;
  ready: () => Promise<boolean>;
  migrate: () => Promise<number>;
}

export async function createMongoRepositories(uri: string): Promise<MongoRepositories> {
  await connectDatabase(uri);

  return {
    workspaces: new MongoWorkspaceRepository(),
    members: new MongoMemberRepository(),
    tasks: new MongoTaskRepository(),
    activity: new MongoActivityRepository(),
    teams: new MongoTeamRepository(),
    labels: new MongoLabelRepository(),
    comments: new MongoCommentRepository(),
    notifications: new MongoNotificationRepository(),
    folders: new MongoFolderRepository(),
    notes: new MongoNoteRepository(),
    close: disconnectDatabase,
    ready: databaseReady,
    migrate: () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error('The database connection is not open');
      return runMigrations(db);
    },
  };
}
