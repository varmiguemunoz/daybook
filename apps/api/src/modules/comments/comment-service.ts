import { randomUUID } from 'node:crypto';
import { can, commentSchema, type Comment, type CreateCommentInput, type Member } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import { badRequest, forbidden, notFound } from '../../http/errors';
import { recordActivity } from '../activity/activity-service';
import { notify } from '../notifications/notification-service';
import { emit } from '../../shared/events/bus';

function withDefaults(comment: Comment): Comment {
  return { ...comment, parentId: comment.parentId ?? null, deletedAt: comment.deletedAt ?? null };
}

// A deleted comment that still has replies keeps its place in the thread, without its text.
function redacted(comment: Comment): Comment {
  return comment.deletedAt ? { ...comment, body: '', reactions: {} } : comment;
}

export async function listComments(repositories: Repositories, workspaceId: string, taskId: string): Promise<Comment[]> {
  const comments = await repositories.comments.listByTask(workspaceId, taskId);
  return comments.map(withDefaults).map(redacted);
}

async function assertReplyTarget(repositories: Repositories, workspaceId: string, taskId: string, parentId: string): Promise<void> {
  const parent = await repositories.comments.findById(workspaceId, parentId);
  if (!parent || parent.taskId !== taskId) throw notFound('Comment');
  if (parent.parentId) throw badRequest('Replies can only answer a top-level comment');
  if (parent.deletedAt) throw badRequest('That comment was deleted');
}

async function notifyAssignee(
  repositories: Repositories,
  task: { id: string; assigneeId: string | null; key: string; title: string; projectId: string | null },
  workspaceId: string,
  authorId: string,
  body: string,
): Promise<void> {
  if (!task.assigneeId || task.assigneeId === authorId) return;
  const assignee = await repositories.members.findById(workspaceId, task.assigneeId);
  if (!assignee) return;
  await notify(repositories, {
    workspaceId,
    userId: task.assigneeId,
    type: 'comment',
    actorId: authorId,
    taskId: task.id,
    projectId: task.projectId,
    text: `New comment on ${task.key}`,
    snippet: body.slice(0, 120),
    channel: assignee.email ? 'both' : 'inapp',
    recipientEmail: assignee.email,
    emailSubject: `Comment on ${task.title}`,
    emailText: `New comment on ${task.title}: ${body.slice(0, 200)}`,
  });
}

export async function createComment(
  repositories: Repositories,
  workspaceId: string,
  taskId: string,
  authorId: string,
  input: CreateCommentInput,
): Promise<Comment> {
  const task = await repositories.tasks.findById(workspaceId, taskId);
  if (!task) throw notFound('Task');
  if (input.parentId) await assertReplyTarget(repositories, workspaceId, taskId, input.parentId);

  const comment = commentSchema.parse({
    ...input,
    parentId: input.parentId ?? null,
    id: `c_${randomUUID()}`,
    workspaceId,
    taskId,
    authorId,
    reactions: {},
    createdAt: Date.now(),
    editedAt: null,
  });
  const created = await repositories.comments.create(comment);
  await recordActivity(repositories, {
    workspaceId,
    actorId: authorId,
    verb: 'commented',
    taskId,
    detail: created.body.slice(0, 80),
  });
  emit(workspaceId, { type: 'comment.created', payload: created });

  await notifyAssignee(repositories, task, workspaceId, authorId, created.body);

  return created;
}

async function getComment(repositories: Repositories, workspaceId: string, id: string): Promise<Comment> {
  const comment = await repositories.comments.findById(workspaceId, id);
  if (!comment) throw notFound('Comment');
  return comment;
}

export async function updateComment(repositories: Repositories, workspaceId: string, id: string, actor: Member, body: string): Promise<Comment> {
  const comment = await getComment(repositories, workspaceId, id);
  if (comment.authorId !== actor.id) throw forbidden('edit comments written by someone else');
  if (comment.deletedAt) throw badRequest('That comment was deleted');
  const updated = await repositories.comments.update(workspaceId, id, { body, editedAt: Date.now() });
  if (!updated) throw notFound('Comment');
  const edited = withDefaults(updated);
  emit(workspaceId, { type: 'comment.updated', payload: edited });
  return edited;
}

async function hasReplies(repositories: Repositories, workspaceId: string, comment: Comment): Promise<boolean> {
  if (comment.parentId) return false;
  const thread = await repositories.comments.listByTask(workspaceId, comment.taskId);
  return thread.some(entry => entry.parentId === comment.id);
}

// When the last reply under a deleted comment goes, the empty placeholder goes with it.
async function removeEmptyTombstone(repositories: Repositories, workspaceId: string, reply: Comment): Promise<void> {
  if (!reply.parentId) return;
  const parent = await repositories.comments.findById(workspaceId, reply.parentId);
  if (!parent?.deletedAt || (await hasReplies(repositories, workspaceId, parent))) return;
  await repositories.comments.remove(workspaceId, parent.id);
  emit(workspaceId, { type: 'comment.deleted', payload: { id: parent.id, taskId: parent.taskId } });
}

export async function deleteComment(repositories: Repositories, workspaceId: string, id: string, actor: Member): Promise<void> {
  const comment = await getComment(repositories, workspaceId, id);
  if (comment.authorId !== actor.id && !can(actor.role, 'workspace:manage')) throw forbidden('delete comments written by someone else');
  if (await hasReplies(repositories, workspaceId, comment)) {
    const tombstone = await repositories.comments.update(workspaceId, id, { deletedAt: Date.now() });
    if (!tombstone) throw notFound('Comment');
    emit(workspaceId, { type: 'comment.updated', payload: redacted(withDefaults(tombstone)) });
    return;
  }
  const removed = await repositories.comments.remove(workspaceId, id);
  if (!removed) throw notFound('Comment');
  emit(workspaceId, { type: 'comment.deleted', payload: { id, taskId: comment.taskId } });
  await removeEmptyTombstone(repositories, workspaceId, comment);
}

export async function toggleReaction(repositories: Repositories, workspaceId: string, commentId: string, memberId: string, emoji: string): Promise<Comment> {
  const current = await getComment(repositories, workspaceId, commentId);
  const reactions = new Map(Object.entries(current.reactions));
  const list = reactions.get(emoji) ?? [];
  const next = list.includes(memberId) ? list.filter(id => id !== memberId) : [...list, memberId];
  if (next.length === 0) reactions.delete(emoji);
  else reactions.set(emoji, next);
  const updated = await repositories.comments.update(workspaceId, commentId, { reactions: Object.fromEntries(reactions) });
  if (!updated) throw notFound('Comment');
  const reacted = withDefaults(updated);
  emit(workspaceId, { type: 'comment.updated', payload: reacted });
  return reacted;
}
