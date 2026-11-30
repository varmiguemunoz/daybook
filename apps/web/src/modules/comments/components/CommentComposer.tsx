import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Avatar } from '@/modules/core/components/Avatar';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';
import { isComposing, isPlainEnter } from '@/modules/core/utils/keyboard';
import { useBootstrap } from '@/modules/workspace/services/queries';
import { useCreateComment } from '../services/queries';

interface Props {
  taskId: string;
  parentId?: string;
  label: string;
  placeholder: string;
  autoFocus?: boolean;
  onDone?: () => void;
  onEditLast?: () => boolean;
}

export function CommentComposer({ taskId, parentId, label, placeholder, autoFocus, onDone, onEditLast }: Props) {
  const [body, setBody] = useState('');
  const create = useCreateComment(taskId);
  const { data: bootstrap } = useBootstrap();
  const hintId = useId();

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBody('');
    create.mutate({ body: text, parentId }, { onError: () => setBody(current => current || text) });
    onDone?.();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (isPlainEnter(event)) {
      event.preventDefault();
      if (!isComposing(event)) send();
      return;
    }
    if (event.key === 'Escape' && body) {
      event.preventDefault();
      event.currentTarget.blur();
      return;
    }
    if (event.key === 'Escape' && onDone) {
      event.preventDefault();
      onDone();
      return;
    }
    if (event.key === 'ArrowUp' && !body && onEditLast?.()) event.preventDefault();
  }

  return (
    <form className={`cm-composer ${parentId ? 'reply' : ''}`.trim()} onSubmit={send}>
      {!parentId && <Avatar member={bootstrap?.me} className="sm" tip={false} />}
      <div className="cm-field">
        <textarea
          className="cm-input"
          rows={1}
          value={body}
          onChange={event => setBody(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label={label}
          aria-describedby={parentId ? undefined : hintId}
          placeholder={placeholder}
          maxLength={4_000}
          autoFocus={autoFocus}
          enterKeyHint="send"
        />
        <div className="cm-field-bar">
          <span id={hintId} className="td-hint">
            {parentId ? '' : translate('comments.composerHint')}
          </span>
          <button type="submit" className="btn btn-primary btn-sm cm-send" disabled={!body.trim()} aria-label={translate('comments.send')}>
            <Icon name="arrow-up" size={14} />
          </button>
        </div>
      </div>
    </form>
  );
}
