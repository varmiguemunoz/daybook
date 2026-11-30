import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Comment, CreateCommentInput } from '@daybook/domain';
import { queryKeys, apiFetch } from '@/modules/core/services/api-client';
import { removeById, upsertById } from '@/modules/core/services/cache-updates';
import { toComment, toComments } from '@/modules/core/services/normalize';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import type { Bootstrap } from '@/modules/workspace/services/queries';
import { withoutComment } from '../lib/threads';

type Snapshot = { previous?: Comment[] };

let draftCounter = 0;

export function isPendingComment(comment: Comment): boolean {
  return comment.id.startsWith('draft_');
}

function myMemberId(client: QueryClient): string {
  return client.getQueryData<Bootstrap>(queryKeys.bootstrap)?.me.id ?? '';
}

function draftComment(client: QueryClient, taskId: string, input: CreateCommentInput): Comment {
  return {
    id: `draft_${++draftCounter}`,
    workspaceId: '',
    taskId,
    authorId: myMemberId(client),
    parentId: input.parentId ?? null,
    body: input.body,
    reactions: {},
    createdAt: Date.now(),
    editedAt: null,
    deletedAt: null,
  };
}

function useCommentCache(taskId: string) {
  const client = useQueryClient();
  const key = queryKeys.comments(taskId);

  async function snapshot(): Promise<Snapshot> {
    await client.cancelQueries({ queryKey: key });
    return { previous: client.getQueryData<Comment[]>(key) };
  }

  return {
    client,
    snapshot,
    write: (update: (list: Comment[] | undefined) => Comment[] | undefined) => client.setQueryData<Comment[]>(key, update),
    restore: (saved?: Snapshot) => client.setQueryData(key, saved?.previous),
  };
}

export function useComments(taskId: string) {
  return useQuery({ queryKey: queryKeys.comments(taskId), queryFn: () => apiFetch<unknown[]>(`/api/comments/tasks/${taskId}`).then(toComments) });
}

export function useCreateComment(taskId: string) {
  const cache = useCommentCache(taskId);

  return useMutation<Comment, Error, CreateCommentInput, Snapshot & { draftId?: string }>({
    mutationFn: input => apiFetch<unknown>(`/api/comments/tasks/${taskId}`, { method: 'POST', body: JSON.stringify(input) }).then(toComment),
    onMutate: async input => {
      const saved = await cache.snapshot();
      const draft = draftComment(cache.client, taskId, input);
      cache.write(list => upsertById(list ?? [], draft));
      return { ...saved, draftId: draft.id };
    },
    onSuccess: (created, _input, context) => cache.write(list => upsertById(removeById(list, context?.draftId ?? ''), created)),
    onError: (_error, _input, context) => {
      cache.restore(context);
      showToast(translate('comments.sendFailed'), 'error');
    },
  });
}

export function useUpdateComment(taskId: string) {
  const cache = useCommentCache(taskId);

  return useMutation<Comment, Error, { id: string; body: string }, Snapshot>({
    mutationFn: ({ id, body }) => apiFetch<unknown>(`/api/comments/${id}`, { method: 'PATCH', body: JSON.stringify({ body }) }).then(toComment),
    onMutate: async ({ id, body }) => {
      const saved = await cache.snapshot();
      cache.write(list => list?.map(comment => (comment.id === id ? { ...comment, body, editedAt: Date.now() } : comment)));
      return saved;
    },
    onSuccess: updated => cache.write(list => upsertById(list, updated)),
    onError: (_error, _input, saved) => {
      cache.restore(saved);
      showToast(translate('comments.editFailed'), 'error');
    },
  });
}

export function useDeleteComment(taskId: string) {
  const cache = useCommentCache(taskId);

  return useMutation<unknown, Error, string, Snapshot>({
    mutationFn: id => apiFetch(`/api/comments/${id}`, { method: 'DELETE' }),
    onMutate: async id => {
      const saved = await cache.snapshot();
      cache.write(list => withoutComment(list, id));
      return saved;
    },
    onError: (_error, _id, saved) => {
      cache.restore(saved);
      showToast(translate('comments.deleteFailed'), 'error');
    },
  });
}

function toggledReactions(comment: Comment, emoji: string, memberId: string): Comment['reactions'] {
  const reactions = { ...comment.reactions };
  const members = reactions[emoji] ?? [];
  const next = members.includes(memberId) ? members.filter(id => id !== memberId) : [...members, memberId];
  if (next.length) reactions[emoji] = next;
  else delete reactions[emoji];
  return reactions;
}

export function useToggleReaction(taskId: string) {
  const cache = useCommentCache(taskId);

  return useMutation<Comment, Error, { id: string; emoji: string }, Snapshot>({
    mutationFn: ({ id, emoji }) => apiFetch<unknown>(`/api/comments/${id}/reactions`, { method: 'POST', body: JSON.stringify({ emoji }) }).then(toComment),
    onMutate: async ({ id, emoji }) => {
      const saved = await cache.snapshot();
      const me = myMemberId(cache.client);
      cache.write(list => list?.map(comment => (comment.id === id ? { ...comment, reactions: toggledReactions(comment, emoji, me) } : comment)));
      return saved;
    },
    onSuccess: updated => cache.write(list => upsertById(list, updated)),
    onError: (_error, _input, saved) => cache.restore(saved),
  });
}
