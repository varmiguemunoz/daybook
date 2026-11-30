import { randomUUID } from 'node:crypto';
import { ACTIVITY_KIND_VERBS, activitySchema, type Activity, type ActivityKind, type ActivityPage, type ActivityVerb } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import { currentSource } from '../../shared/request-context';
import { emit } from '../../shared/events/bus';

export interface ActivityInput {
  workspaceId: string;
  actorId: string;
  verb: ActivityVerb;
  taskId?: string | null;
  projectId?: string | null;
  detail?: string;
}

export async function recordActivity(repositories: Repositories, input: ActivityInput): Promise<void> {
  const activity = activitySchema.parse({
    id: `a_${randomUUID()}`,
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    verb: input.verb,
    taskId: input.taskId ?? null,
    projectId: input.projectId ?? null,
    detail: input.detail ?? '',
    via: currentSource(),
    at: Date.now(),
  });

  await repositories.activity.append(activity);
  emit(input.workspaceId, { type: 'activity.created', payload: activity });
}

export interface ActivityPageInput {
  limit: number;
  cursor?: string | null;
  kind?: ActivityKind;
  actorId?: string | null;
}

export function encodeCursor(activity: Activity): string {
  return `${activity.at}:${activity.id}`;
}

export function decodeCursor(cursor: string | null | undefined): { at: number; id: string } | undefined {
  const separator = cursor?.indexOf(':') ?? -1;
  if (!cursor || separator < 1) return undefined;
  const at = Number(cursor.slice(0, separator));
  const id = cursor.slice(separator + 1);
  return Number.isFinite(at) && id ? { at, id } : undefined;
}

export async function activityPage(repositories: Repositories, workspaceId: string, input: ActivityPageInput): Promise<ActivityPage> {
  const rows = await repositories.activity.list(workspaceId, {
    limit: input.limit + 1,
    before: decodeCursor(input.cursor),
    actorId: input.actorId ?? undefined,
    verbs: input.kind && input.kind !== 'all' ? ACTIVITY_KIND_VERBS[input.kind] : undefined,
  });
  const items = rows.slice(0, input.limit);
  const last = items.at(-1);
  return { items, nextCursor: rows.length > input.limit && last ? encodeCursor(last) : null };
}
