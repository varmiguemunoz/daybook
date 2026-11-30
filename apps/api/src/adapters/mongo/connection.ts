/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose from 'mongoose';
import type { ZodType } from 'zod';
import { log } from '../../shared/log';

export async function connectDatabase(uri: string): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5_000 });
}

export async function databaseReady(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return false;
  return mongoose.connection.db
    .admin()
    .ping()
    .then(() => true)
    .catch(() => false);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

interface DocumentSource {
  toObject?: (options: object) => Record<string, unknown>;
}

export function toDomain<T>(document: unknown): T | null {
  if (!document) return null;
  const source = document as DocumentSource;
  const raw = source.toObject ? source.toObject({ versionKey: false }) : (document as Record<string, unknown>);
  const { _id, ...rest } = raw;
  return { id: String(_id), ...rest } as T;
}

// Applies the domain defaults to every stored document, so fields added after a document was written never arrive missing.
export function parsed<T>(schema: ZodType<T>, document: unknown): T | null {
  const raw = toDomain<Record<string, unknown>>(document);
  if (!raw) return null;
  const result = schema.safeParse(raw);
  if (result.success) return { ...raw, ...result.data } as T;
  log('warn', 'stored document does not match its schema', {
    id: raw.id,
    issues: result.error.issues.slice(0, 3).map(issue => `${issue.path.join('.')}: ${issue.message}`),
  });
  return raw as T;
}

export function parsedMany<T>(schema: ZodType<T>, documents: unknown[]): T[] {
  return documents.map(document => parsed(schema, document) as T);
}

export function modelFor(definition: { name: string; schema: unknown }): any {
  const models = mongoose.models as Record<string, any>;
  const existing = models[definition.name];
  if (existing) return existing;
  return mongoose.model(definition.name, definition.schema as any);
}

export function upsertUpdate<T extends object>(document: T & { id: string }, patch: Partial<T>): Record<string, unknown> {
  const { id, ...rest } = document;
  const insertOnly = Object.fromEntries(Object.entries(rest).filter(([key]) => !(key in patch)));
  return { $setOnInsert: { _id: id, ...insertOnly }, $set: patch };
}
