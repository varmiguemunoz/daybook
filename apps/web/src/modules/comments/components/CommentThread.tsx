import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from 'react';
import { can, type Member, type Task } from '@daybook/domain';
import { translate } from '@/modules/core/i18n/i18n';
import { hasModifier } from '@/modules/core/utils/keyboard';
import { useMembers } from '@/modules/members/services/queries';
import { useBootstrap } from '@/modules/workspace/services/queries';
import { useComments, useDeleteComment, useUpdateComment } from '../services/queries';
import { useUndoableDelete } from '../hooks/use-undoable-delete';
import { actionsFor, runShortcut, type ActionContext } from '../lib/comment-actions';
import { buildThreads, lastCommentBy } from '../lib/threads';
import { CommentComposer } from './CommentComposer';
import { ThreadItem, type ThreadView } from './ThreadItem';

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

type ThreadState = ReturnType<typeof useThreadState>;

function useActionContext(state: ThreadState, list: RefObject<HTMLOListElement | null>): ActionContext {
  const { me, deletions, update } = state;
  return {
    meId: me?.id,
    isAdmin: me ? can(me.role, 'workspace:manage') : false,
    setReplyTo: state.setReplyTo,
    setEditingId: state.setEditingId,
    scheduleDelete: deletions.schedule,
    undoDelete: deletions.undo,
    saveBody: (id, body) => update.mutate({ id, body }),
    focusLater: (id, selector = '') => requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-comment-id="${id}"]${selector}`)?.focus()),
  };
}

function useThreadView(task: Task, state: ThreadState, context: ActionContext): ThreadView {
  const { comments, activeId } = state;
  const threads = buildThreads(comments);
  const focusId = activeId && comments.some(comment => comment.id === activeId) ? activeId : threads[0]?.comment.id;
  return {
    taskId: task.id,
    meId: state.me?.id ?? '',
    memberById: new Map<string, Member>(state.members.map(member => [member.id, member])),
    editingId: state.editingId,
    replyTo: state.replyTo,
    focusId,
    pending: state.deletions.pending,
    actionsFor: comment => actionsFor(comment, context),
    onReplyDone: parentId => {
      state.setReplyTo(null);
      context.focusLater(parentId);
    },
  };
}

function useListKeys(state: ThreadState, context: ActionContext, list: RefObject<HTMLOListElement | null>) {
  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const item = event.target as HTMLElement;
    if (!item.matches('[data-comment-id]')) return;
    if (ROVING_KEYS.includes(event.key)) {
      event.preventDefault();
      rovingTarget(commentElements(list.current), item, event.key)?.focus();
      return;
    }
    const comment = state.comments.find(entry => entry.id === item.dataset.commentId);
    if (!comment || hasModifier(event) || state.deletions.pending.includes(comment.id)) return;
    if (runShortcut(event.key.toLowerCase(), comment, state.comments, context)) event.preventDefault();
  }

  function onFocus(event: FocusEvent<HTMLOListElement>) {
    const id = (event.target as HTMLElement).dataset.commentId;
    if (id) state.setActiveId(id);
  }

  return { onKeyDown, onFocus };
}

function editLastOf(state: ThreadState): () => boolean {
  return () => {
    const last = state.me ? lastCommentBy(state.comments, state.me.id) : undefined;
    if (last) state.setEditingId(last.id);
    return Boolean(last);
  };
}

function ThreadHeader({ headingId, state, hasThreads }: { headingId: string; state: ThreadState; hasThreads: boolean }) {
  const visible = state.comments.filter(comment => !comment.deletedAt).length;
  return (
    <div className="td-sec-h">
      <h2 id={headingId}>{translate('comments.title')}</h2>
      {state.comments.length > 0 && <span className="numeral td-count">{visible}</span>}
      <span className="sp" />
      {hasThreads && <span className="td-hint cm-keys">{translate('comments.threadHint')}</span>}
    </div>
  );
}

export function CommentThread({ task }: { task: Task }) {
  const state = useThreadState(task);
  const list = useRef<HTMLOListElement>(null);
  const headingId = useId();
  const context = useActionContext(state, list);
  const view = useThreadView(task, state, context);
  const keys = useListKeys(state, context, list);
  const threads = buildThreads(state.comments);

  return (
    <section className="td-sec cm-sec" aria-labelledby={headingId}>
      <ThreadHeader headingId={headingId} state={state} hasThreads={threads.length > 0} />
      {state.isLoading && <ThreadSkeleton />}
      {!state.isLoading && threads.length === 0 && <p className="cm-empty">{translate('comments.empty')}</p>}
      {threads.length > 0 && (
        <ol ref={list} className="cm-list" aria-label={translate('comments.listLabel', { key: task.key })} onKeyDown={keys.onKeyDown} onFocus={keys.onFocus}>
          {threads.map(thread => (
            <ThreadItem key={thread.comment.id} comment={thread.comment} replies={thread.replies} view={view} />
          ))}
        </ol>
      )}
      <CommentComposer taskId={task.id} label={translate('comments.label')} placeholder={translate('comments.placeholder')} onEditLast={editLastOf(state)} />
    </section>
  );
}
