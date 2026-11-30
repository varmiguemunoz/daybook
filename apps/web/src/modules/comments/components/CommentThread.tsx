import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { can, type Comment, type Member, type Task } from '@daybook/domain';
import { announce } from '@/modules/core/components/Announcer';
import { translate } from '@/modules/core/i18n/i18n';
import { hasModifier } from '@/modules/core/utils/keyboard';
import { useMembers } from '@/modules/members/services/queries';
import { useBootstrap } from '@/modules/workspace/services/queries';
import { isPendingComment, useComments, useDeleteComment, useUpdateComment } from '../services/queries';
import { useUndoableDelete } from '../hooks/use-undoable-delete';
import { buildThreads, lastCommentBy } from '../lib/threads';
import { CommentComposer } from './CommentComposer';
import { CommentItem, type CommentActions } from './CommentItem';

const ROVING_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

function commentElements(list: HTMLElement | null): HTMLElement[] {
  return list ? [...list.querySelectorAll<HTMLElement>('[data-comment-id]')] : [];
}

function rovingTarget(items: HTMLElement[], current: HTMLElement, key: string): HTMLElement | undefined {
  const index = items.indexOf(current);
  const targets: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 };
  const next = targets[key] ?? index;
  return items[Math.max(0, Math.min(items.length - 1, next))];
}

function ThreadSkeleton() {
  return (
    <div className="cm-skel" aria-hidden="true">
      {[0, 1].map(row => (
        <div key={row} className="cm-row">
          <span className="skel skel-circle" />
          <div className="grow">
            <span className="skel skel-line" style={{ width: '30%' }} />
            <span className="skel skel-line" style={{ width: row ? '55%' : '80%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function useThreadState(task: Task) {
  const { data: comments = [], isLoading } = useComments(task.id);
  const { data: members = [] } = useMembers();
  const { data: bootstrap } = useBootstrap();
  const update = useUpdateComment(task.id);
  const remove = useDeleteComment(task.id);
  const deletions = useUndoableDelete(remove.mutate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  return { comments, isLoading, members, me: bootstrap?.me, update, deletions, editingId, setEditingId, replyTo, setReplyTo, activeId, setActiveId };
}

export function CommentThread({ task }: { task: Task }) {
  const state = useThreadState(task);
  const { comments, members, me, deletions, editingId, setEditingId, replyTo, setReplyTo } = state;
  const list = useRef<HTMLOListElement>(null);
  const headingId = useId();
  const threads = buildThreads(comments);
  const memberById = new Map<string, Member>(members.map(member => [member.id, member]));
  const isAdmin = me ? can(me.role, 'workspace:manage') : false;
  const focusId = state.activeId && comments.some(comment => comment.id === state.activeId) ? state.activeId : threads[0]?.comment.id;

  function focusLater(id: string, selector = '') {
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-comment-id="${id}"]${selector}`)?.focus());
  }

  function replyTarget(comment: Comment): string | null {
    const parent = comments.find(entry => entry.id === (comment.parentId ?? comment.id));
    return parent && !parent.deletedAt && !isPendingComment(parent) ? parent.id : null;
  }

  function actionsFor(comment: Comment): CommentActions {
    const mine = comment.authorId === me?.id;
    const live = !comment.deletedAt && !isPendingComment(comment);
    return {
      onReply: !comment.parentId && live ? () => setReplyTo(comment.id) : undefined,
      onEdit: mine && live ? () => setEditingId(comment.id) : undefined,
      onDelete:
        (mine || isAdmin) && live
          ? () => {
              deletions.schedule(comment.id);
              announce(translate('comments.deleted'));
              focusLater(comment.id, ' .cm-undo button');
            }
          : undefined,
      onSave: body => {
        setEditingId(null);
        if (body !== comment.body) state.update.mutate({ id: comment.id, body });
        focusLater(comment.id);
      },
      onCancelEdit: () => {
        setEditingId(null);
        focusLater(comment.id);
      },
      onUndo: () => {
        deletions.undo(comment.id);
        announce(translate('comments.restored'));
        focusLater(comment.id);
      },
    };
  }

  function onListKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const item = event.target as HTMLElement;
    if (!item.matches('[data-comment-id]')) return;
    if (ROVING_KEYS.includes(event.key)) {
      event.preventDefault();
      rovingTarget(commentElements(list.current), item, event.key)?.focus();
      return;
    }
    const comment = comments.find(entry => entry.id === item.dataset.commentId);
    if (!comment || hasModifier(event) || deletions.pending.includes(comment.id)) return;
    const key = event.key.toLowerCase();
    const target = replyTarget(comment);
    if (key === 'r' && target) {
      event.preventDefault();
      setReplyTo(target);
    }
    if (key === 'e' && actionsFor(comment).onEdit) {
      event.preventDefault();
      setEditingId(comment.id);
    }
  }

  function onListFocus(event: FocusEvent<HTMLOListElement>) {
    const id = (event.target as HTMLElement).dataset.commentId;
    if (id) state.setActiveId(id);
  }

  function editLast(): boolean {
    const last = me ? lastCommentBy(comments, me.id) : undefined;
    if (!last) return false;
    setEditingId(last.id);
    return true;
  }

  function renderItem(comment: Comment, replies?: Comment[]) {
    const author = memberById.get(comment.authorId);
    return (
      <CommentItem
        key={comment.id}
        comment={comment}
        author={author}
        me={me?.id ?? ''}
        editing={editingId === comment.id}
        removing={deletions.pending.includes(comment.id)}
        focusable={focusId === comment.id}
        actions={actionsFor(comment)}
      >
        {replies && (replies.length > 0 || replyTo === comment.id) && (
          <div className="cm-thread">
            {replies.length > 0 && (
              <ol className="cm-replies" aria-label={translate('comments.replies', { name: author?.name ?? translate('comments.someone') })}>
                {replies.map(reply => renderItem(reply))}
              </ol>
            )}
            {replyTo === comment.id && (
              <CommentComposer
                taskId={task.id}
                parentId={comment.id}
                label={translate('comments.replyLabel', { name: author?.name ?? translate('comments.someone') })}
                placeholder={translate('comments.replyPlaceholder')}
                autoFocus
                onDone={() => {
                  setReplyTo(null);
                  focusLater(comment.id);
                }}
              />
            )}
          </div>
        )}
      </CommentItem>
    );
  }

  return (
    <section className="td-sec cm-sec" aria-labelledby={headingId}>
      <div className="td-sec-h">
        <h3 id={headingId}>{translate('comments.title')}</h3>
        {comments.length > 0 && <span className="numeral td-count">{comments.filter(comment => !comment.deletedAt).length}</span>}
        <span className="sp" />
        {threads.length > 0 && <span className="td-hint cm-keys">{translate('comments.threadHint')}</span>}
      </div>
      {state.isLoading && <ThreadSkeleton />}
      {!state.isLoading && threads.length === 0 && <p className="cm-empty">{translate('comments.empty')}</p>}
      {threads.length > 0 && (
        <ol ref={list} className="cm-list" aria-label={translate('comments.listLabel', { key: task.key })} onKeyDown={onListKeyDown} onFocus={onListFocus}>
          {threads.map(thread => renderItem(thread.comment, thread.replies))}
        </ol>
      )}
      <CommentComposer taskId={task.id} label={translate('comments.label')} placeholder={translate('comments.placeholder')} onEditLast={editLast} />
    </section>
  );
}
