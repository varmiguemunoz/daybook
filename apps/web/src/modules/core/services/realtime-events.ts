import type { QueryClient } from '@tanstack/react-query';
import type { Label } from '@daybook/domain';
import { addActivity, dropComment, dropTask, removeById, upsertById, writeComment, writeTask } from './cache-updates';
import { toActivity, toComment, toTask } from './normalize';
import { queryKeys } from './api-client';

type Handler = (client: QueryClient, payload: unknown) => void;

const INSIGHTS_DEBOUNCE_MS = 1500;
let insightsTimer: ReturnType<typeof setTimeout> | undefined;

/** Task bursts (bulk edits, drags) refetch the dashboard report once they settle, not once per event. */
function refreshInsightsSoon(client: QueryClient): void {
  clearTimeout(insightsTimer);
  insightsTimer = setTimeout(() => void client.invalidateQueries({ queryKey: ['insights'] }), INSIGHTS_DEBOUNCE_MS);
}

function idOf(payload: unknown): string | undefined {
  return (payload as { id?: string } | undefined)?.id;
}

function invalidate(...keys: ReadonlyArray<readonly unknown[]>): Handler {
  return client => keys.forEach(queryKey => void client.invalidateQueries({ queryKey }));
}

function writeLabel(client: QueryClient, payload: unknown): void {
  client.setQueryData<Label[]>(queryKeys.labels, list => upsertById(list, payload as Label));
}

function dropLabel(client: QueryClient, payload: unknown): void {
  const id = idOf(payload);
  if (id) client.setQueryData<Label[]>(queryKeys.labels, list => removeById(list, id));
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
  'task.created': (client, payload) => writeTask(client, toTask(payload)),
  'task.updated': (client, payload) => writeTask(client, toTask(payload)),
  'task.deleted': (client, payload) => {
    const id = idOf(payload);
    if (id) dropTask(client, id);
  },
  'comment.created': (client, payload) => writeComment(client, toComment(payload)),
  'comment.updated': (client, payload) => writeComment(client, toComment(payload)),
  'comment.deleted': (client, payload) => {
    const { id, taskId } = payload as { id: string; taskId: string };
    dropComment(client, taskId, id);
  },
  'label.created': writeLabel,
  'label.updated': writeLabel,
  'label.deleted': dropLabel,
  'activity.created': (client, payload) => addActivity(client, toActivity(payload)),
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
  if (type.startsWith('task.') || type.startsWith('member.')) refreshInsightsSoon(client);
}
