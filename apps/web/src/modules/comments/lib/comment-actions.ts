import type { Comment } from '@daybook/domain';
import { announce } from '@/modules/core/components/Announcer';
import { translate } from '@/modules/core/i18n/i18n';
import { isPendingComment } from '../services/queries';
import type { CommentActions } from '../components/CommentItem';

export interface ActionContext {
  meId: string | undefined;
  isAdmin: boolean;
  setReplyTo: (id: string | null) => void;
  setEditingId: (id: string | null) => void;
  scheduleDelete: (id: string) => void;
  undoDelete: (id: string) => void;
  saveBody: (id: string, body: string) => void;
  focusLater: (id: string, selector?: string) => void;
}

export function isLive(comment: Comment): boolean {
  return !comment.deletedAt && !isPendingComment(comment);
}

function canEdit(comment: Comment, context: ActionContext): boolean {
  return comment.authorId === context.meId && isLive(comment);
}

function canDelete(comment: Comment, context: ActionContext): boolean {
  return (comment.authorId === context.meId || context.isAdmin) && isLive(comment);
}

function deleteAction(comment: Comment, context: ActionContext): () => void {
  return () => {
    context.scheduleDelete(comment.id);
    announce(translate('comments.deleted'));
    context.focusLater(comment.id, ' .cm-undo button');
  };
}

function editingActions(comment: Comment, context: ActionContext): Pick<CommentActions, 'onSave' | 'onCancelEdit' | 'onUndo'> {
  return {
    onSave: body => {
      context.setEditingId(null);
      if (body !== comment.body) context.saveBody(comment.id, body);
      context.focusLater(comment.id);
    },
    onCancelEdit: () => {
      context.setEditingId(null);
      context.focusLater(comment.id);
    },
    onUndo: () => {
      context.undoDelete(comment.id);
      announce(translate('comments.restored'));
      context.focusLater(comment.id);
    },
  };
}

/** What a viewer may do with one comment: reply to top-level ones, edit their own, delete their own (admins any). */
export function actionsFor(comment: Comment, context: ActionContext): CommentActions {
  const live = isLive(comment);
  return {
    onReply: !comment.parentId && live ? () => context.setReplyTo(comment.id) : undefined,
    onEdit: canEdit(comment, context) ? () => context.setEditingId(comment.id) : undefined,
    onDelete: canDelete(comment, context) ? deleteAction(comment, context) : undefined,
    ...editingActions(comment, context),
  };
}

/** Replies always attach to the top-level comment, and never to one that is gone or still sending. */
export function replyTarget(comment: Comment, comments: Comment[]): string | null {
  const parent = comments.find(entry => entry.id === (comment.parentId ?? comment.id));
  return parent && isLive(parent) ? parent.id : null;
}

/** Keyboard shortcuts on a focused comment: R replies, E edits. Returns whether one ran. */
export function runShortcut(key: string, comment: Comment, comments: Comment[], context: ActionContext): boolean {
  const target = key === 'r' ? replyTarget(comment, comments) : null;
  if (target) {
    context.setReplyTo(target);
    return true;
  }
  if (key === 'e' && canEdit(comment, context)) {
    context.setEditingId(comment.id);
    return true;
  }
  return false;
}
