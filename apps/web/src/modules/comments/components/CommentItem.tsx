import { useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Comment, Member } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';
import { formatDateTime, timeAgo } from '@/modules/core/utils/dates';
import { isComposing, isPlainEnter } from '@/modules/core/utils/keyboard';
import { isPendingComment } from '../services/queries';
import { CommentReactions, ReactionPicker } from './CommentReactions';

export interface CommentActions {
  onReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSave: (body: string) => void;
  onCancelEdit: () => void;
  onUndo: () => void;
}

interface Props {
  comment: Comment;
  author: Member | undefined;
  me: string;
  editing: boolean;
  removing: boolean;
  focusable: boolean;
  actions: CommentActions;
  children?: ReactNode;
}

function CommentEditor({ initial, onSave, onCancel }: { initial: string; onSave: (body: string) => void; onCancel: () => void }) {
  const [body, setBody] = useState(initial);
  const save = () => (body.trim() ? onSave(body.trim()) : onCancel());

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    event.stopPropagation();
    if (isPlainEnter(event)) {
      event.preventDefault();
      if (!isComposing(event)) save();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    <div className="cm-edit">
      <textarea
        className="cm-input"
        value={body}
        onChange={event => setBody(event.target.value)}
        onKeyDown={onKeyDown}
        aria-label={translate('comments.editLabel')}
        maxLength={4_000}
        autoFocus
        onFocus={event => event.currentTarget.setSelectionRange(body.length, body.length)}
      />
      <div className="cm-edit-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          {translate('comments.cancel')}
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={save}>
          {translate('comments.save')}
        </button>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, onClick, shortcut, danger }: { icon: string; label: string; onClick: () => void; shortcut?: string; danger?: boolean }) {
  return (
    <button type="button" className={`ibtn ibtn-xs cm-act ${danger ? 'td-danger' : ''}`.trim()} onClick={onClick} aria-label={label} data-tip={label} aria-keyshortcuts={shortcut}>
      <Icon name={icon} size={14} />
    </button>
  );
}

function CommentTools({ comment, actions }: { comment: Comment; actions: CommentActions }) {
  return (
    <div className="cm-tools">
      <ReactionPicker comment={comment} />
      {actions.onReply && <ActionButton icon="reply" label={translate('comments.reply')} onClick={actions.onReply} shortcut="R" />}
      {actions.onEdit && <ActionButton icon="pencil" label={translate('comments.edit')} onClick={actions.onEdit} shortcut="E" />}
      {actions.onDelete && <ActionButton icon="trash-2" label={translate('comments.delete')} onClick={actions.onDelete} danger />}
    </div>
  );
}

function UndoRow({ onUndo }: { onUndo: () => void }) {
  return (
    <div className="cm-undo">
      <Icon name="trash-2" size={14} />
      <span>{translate('comments.deleted')}</span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onUndo}>
        <Icon name="undo-2" size={13} />
        {translate('comments.undo')}
      </button>
      <span className="cm-undo-timer" aria-hidden="true" />
    </div>
  );
}

function CommentBody({ comment, editing, actions }: { comment: Comment; editing: boolean; actions: CommentActions }) {
  if (comment.deletedAt) return <p className="cm-body gone">{translate('comments.deletedPlaceholder')}</p>;
  if (editing) return <CommentEditor initial={comment.body} onSave={actions.onSave} onCancel={actions.onCancelEdit} />;
  return <p className="cm-body">{comment.body}</p>;
}

function CommentHead({ comment, name, tools }: { comment: Comment; name: string; tools?: ReactNode }) {
  const created = new Date(comment.createdAt);
  return (
    <div className="cm-head">
      <span className="cm-author">{name}</span>
      <time dateTime={created.toISOString()} title={formatDateTime(comment.createdAt)}>
        {timeAgo(comment.createdAt)}
      </time>
      {comment.editedAt && !comment.deletedAt && <span className="cm-flag">{translate('comments.edited')}</span>}
      {isPendingComment(comment) && <span className="cm-flag">{translate('comments.sending')}</span>}
      {tools}
    </div>
  );
}

export function CommentItem({ comment, author, me, editing, removing, focusable, actions, children }: Props) {
  const name = author?.name ?? translate('comments.someone');
  const quiet = Boolean(comment.deletedAt) || isPendingComment(comment);

  return (
    <li
      className={`cm ${isPendingComment(comment) ? 'pending' : ''} ${editing ? 'editing' : ''}`.trim()}
      data-comment-id={comment.id}
      tabIndex={focusable ? 0 : -1}
      aria-label={translate('comments.itemLabel', { name, time: timeAgo(comment.createdAt) })}
    >
      {removing ? (
        <UndoRow onUndo={actions.onUndo} />
      ) : (
        <div className="cm-row">
          <Avatar member={author} className="sm" tip={false} />
          <div className="cm-main">
            <CommentHead comment={comment} name={name} tools={!quiet && !editing && <CommentTools comment={comment} actions={actions} />} />
            <CommentBody comment={comment} editing={editing} actions={actions} />
            {!quiet && !editing && <CommentReactions comment={comment} me={me} />}
          </div>
        </div>
      )}
      {children}
    </li>
  );
}
