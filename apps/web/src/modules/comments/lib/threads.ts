import type { Comment } from '@daybook/domain';

export interface Thread {
  comment: Comment;
  replies: Comment[];
}

const byCreatedAt = (a: Comment, b: Comment) => a.createdAt - b.createdAt;

function hasReplies(comments: Comment[], id: string): boolean {
  return comments.some(comment => comment.parentId === id);
}

function tombstone(comment: Comment): Comment {
  return { ...comment, body: '', reactions: {}, deletedAt: Date.now() };
}

export function withoutComment(comments: Comment[] | undefined, id: string): Comment[] | undefined {
  const target = comments?.find(comment => comment.id === id);
  if (!comments || !target) return comments;
  if (hasReplies(comments, id)) return comments.map(comment => (comment.id === id ? tombstone(comment) : comment));
  const rest = comments.filter(comment => comment.id !== id);
  const parent = rest.find(comment => comment.id === target.parentId);
  if (parent?.deletedAt && !hasReplies(rest, parent.id)) return rest.filter(comment => comment.id !== parent.id);
  return rest;
}

export function buildThreads(comments: Comment[]): Thread[] {
  const sorted = [...comments].sort(byCreatedAt);
  return sorted
    .filter(comment => !comment.parentId)
    .map(comment => ({ comment, replies: sorted.filter(reply => reply.parentId === comment.id) }))
    .filter(thread => !thread.comment.deletedAt || thread.replies.length > 0);
}

export function lastCommentBy(comments: Comment[], memberId: string): Comment | undefined {
  return [...comments].sort(byCreatedAt).findLast(comment => comment.authorId === memberId && !comment.deletedAt && !comment.id.startsWith('draft_'));
}
