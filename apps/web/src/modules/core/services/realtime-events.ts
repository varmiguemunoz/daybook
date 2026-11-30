import type { QueryClient } from '@tanstack/react-query';
import type { Activity, Comment, Task } from '@daybook/domain';
import { addActivity, dropComment, dropTask, writeComment, writeTask } from './cache-updates';
import { queryKeys } from './api-client';

type Handler = (client: QueryClient, payload: unknown) => void;

function idOf(payload: unknown): string | undefined {
  return (payload as { id?: string } | undefined)?.id;
}

function invalidate(...keys: ReadonlyArray<readonly unknown[]>): Handler {
  return client => keys.forEach(queryKey => void client.invalidateQueries({ queryKey }));
}

function refreshNote(client: QueryClient, payload: unknown): void {
  void client.invalidateQueries({ queryKey: queryKeys.notes });
  const id = idOf(payload);
  if (id) void client.invalidateQueries({ queryKey: queryKeys.note(id) });
}

function forgetNote(client: QueryClient, payload: unknown): void {
  void client.invalidateQueries({ queryKey: queryKeys.notes });
  const id = idOf(payload);
  if (id) client.removeQueries({ queryKey: queryKeys.note(id) });
}

/** What each server event changes in the cache. Events that carry their entity patch it in place; the rest refetch only what they touch. */
const HANDLERS: Record<string, Handler> = {
  'task.created': (client, payload) => writeTask(client, payload as Task),
  'task.updated': (client, payload) => writeTask(client, payload as Task),
  'task.deleted': (client, payload) => {
    const id = idOf(payload);
    if (id) dropTask(client, id);
  },
  'comment.created': (client, payload) => writeComment(client, payload as Comment),
  'comment.updated': (client, payload) => writeComment(client, payload as Comment),
  'comment.deleted': (client, payload) => {
    const { id, taskId } = payload as { id: string; taskId: string };
    dropComment(client, taskId, id);
  },
  'activity.created': (client, payload) => addActivity(client, payload as Activity),
  'note.created': invalidate(queryKeys.notes),
  'note.updated': refreshNote,
  'note.deleted': forgetNote,
  'folder.changed': invalidate(queryKeys.folders, queryKeys.notes),
  'notification.created': invalidate(['notifications']),
  'member.updated': invalidate(queryKeys.members, queryKeys.bootstrap),
  'member.removed': invalidate(queryKeys.members, queryKeys.teams, queryKeys.tasks, queryKeys.bootstrap),
};

export function applyServerEvent(client: QueryClient, type: string, payload: unknown): void {
  HANDLERS[type]?.(client, payload);
}
