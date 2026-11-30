import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { activityMatches, type Activity, type ActivityKind, type ActivityPage, type Comment, type Task } from '@daybook/domain';
import type { Bootstrap } from '@/modules/workspace/services/queries';
import { queryKeys } from './api-client';

interface Identified {
  id: string;
}

export function upsertById<Item extends Identified>(list: Item[] | undefined, item: Item): Item[] | undefined {
  if (!list) return list;
  const index = list.findIndex(entry => entry.id === item.id);
  if (index === -1) return [...list, item];
  return list.map(entry => (entry.id === item.id ? item : entry));
}

export function removeById<Item extends Identified>(list: Item[] | undefined, id: string): Item[] | undefined {
  return list?.filter(entry => entry.id !== id);
}

function prependUnique<Item extends Identified>(list: Item[] | undefined, item: Item): Item[] | undefined {
  if (!list || list.some(entry => entry.id === item.id)) return list;
  return [item, ...list];
}

const heldTasks = new Map<string, Task>();

function isSavingTasks(client: QueryClient): boolean {
  return client.isMutating({ mutationKey: queryKeys.tasks }) > 0;
}

function newer(current: Task | undefined, incoming: Task): boolean {
  return !current || current.updatedAt < incoming.updatedAt;
}

function upsertIfNewer(list: Task[] | undefined, task: Task): Task[] | undefined {
  return newer(list?.find(entry => entry.id === task.id), task) ? upsertById(list, task) : list;
}

/** Applies a task the server sent. While a local edit is in flight it is held, so it cannot undo that edit's optimistic state. */
export function writeTask(client: QueryClient, task: Task): void {
  if (!isSavingTasks(client)) {
    client.setQueryData<Task[]>(queryKeys.tasks, list => upsertIfNewer(list, task));
    return;
  }
  if (newer(heldTasks.get(task.id), task)) heldTasks.set(task.id, task);
}

/** After the last local edit settles, applies the held server versions that are newer than what the edit returned. */
export function releaseHeldTasks(client: QueryClient): void {
  const held = [...heldTasks.values()];
  heldTasks.clear();
  if (held.length) client.setQueryData<Task[]>(queryKeys.tasks, list => held.reduce(upsertIfNewer, list));
}

export function dropTask(client: QueryClient, id: string): void {
  client.setQueryData<Task[]>(queryKeys.tasks, list => removeById(list, id));
}

function isDraftOf(entry: Comment, comment: Comment): boolean {
  return entry.id.startsWith('draft_') && entry.authorId === comment.authorId && entry.body === comment.body;
}

/** Replaces the matching local draft when the server echoes a comment before its own response arrives. */
function withServerComment(list: Comment[] | undefined, comment: Comment): Comment[] | undefined {
  if (!list || list.some(entry => entry.id === comment.id)) return upsertById(list, comment);
  const draft = list.find(entry => isDraftOf(entry, comment));
  return draft ? list.map(entry => (entry === draft ? comment : entry)) : [...list, comment];
}

export function writeComment(client: QueryClient, comment: Comment): void {
  client.setQueryData<Comment[]>(queryKeys.comments(comment.taskId), list => withServerComment(list, comment));
}

export function dropComment(client: QueryClient, taskId: string, id: string): void {
  client.setQueryData<Comment[]>(queryKeys.comments(taskId), list => removeById(list, id));
}

type FeedKey = readonly ['activity', 'feed', ActivityKind, string];

function withNewestActivity(feed: InfiniteData<ActivityPage> | undefined, activity: Activity): InfiniteData<ActivityPage> | undefined {
  const [first, ...rest] = feed?.pages ?? [];
  if (!feed || !first || feed.pages.some(page => page.items.some(entry => entry.id === activity.id))) return feed;
  return { ...feed, pages: [{ ...first, items: [activity, ...first.items] }, ...rest] };
}

export function addActivity(client: QueryClient, activity: Activity): void {
  for (const [key] of client.getQueriesData<InfiniteData<ActivityPage>>({ queryKey: ['activity', 'feed'] })) {
    const [, , kind, actor] = key as unknown as FeedKey;
    if (!activityMatches(activity, kind, actor === 'everyone' ? null : actor)) continue;
    client.setQueryData<InfiniteData<ActivityPage>>(key, feed => withNewestActivity(feed, activity));
  }
  client.setQueryData<Bootstrap>(queryKeys.bootstrap, data => (data ? { ...data, activity: prependUnique(data.activity, activity) ?? data.activity } : data));
}
