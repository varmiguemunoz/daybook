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

// Escape first leaves a half-written comment, then closes the reply box.
function handleEscape(event: KeyboardEvent<HTMLTextAreaElement>, body: string, onDone?: () => void): boolean {
  if (event.key !== 'Escape') return false;
  if (body) event.currentTarget.blur();
  else if (onDone) onDone();
  else return false;
  return true;
}

interface FieldProps extends Pick<Props, 'label' | 'placeholder' | 'autoFocus'> {
  body: string;
  isReply: boolean;
  onChange: (body: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

function ComposerField({ body, isReply, label, placeholder, autoFocus, onChange, onKeyDown }: FieldProps) {
  const hintId = useId();

  return (
    <div className="cm-field">
      <textarea
        className="cm-input"
        rows={1}
        value={body}
        onChange={event => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        aria-label={label}
        aria-describedby={isReply ? undefined : hintId}
        placeholder={placeholder}
        maxLength={4_000}
        autoFocus={autoFocus}
        enterKeyHint="send"
      />
      <div className="cm-field-bar">
        <span id={hintId} className="td-hint">
          {isReply ? '' : translate('comments.composerHint')}
        </span>
        <button type="submit" className="btn btn-primary btn-sm cm-send" disabled={!body.trim()} aria-label={translate('comments.send')}>
          <Icon name="arrow-up" size={14} />
        </button>
      </div>
    </div>
  );
}

export function CommentComposer({ taskId, parentId, label, placeholder, autoFocus, onDone, onEditLast }: Props) {
  const [body, setBody] = useState('');
  const create = useCreateComment(taskId);
  const { data: bootstrap } = useBootstrap();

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
    if (handleEscape(event, body, onDone) || (event.key === 'ArrowUp' && !body && onEditLast?.())) event.preventDefault();
  }

  return (
    <form className={`cm-composer ${parentId ? 'reply' : ''}`.trim()} onSubmit={send}>
      {!parentId && <Avatar member={bootstrap?.me} className="sm" tip={false} />}
      <ComposerField
        body={body}
        isReply={Boolean(parentId)}
        label={label}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={setBody}
        onKeyDown={onKeyDown}
      />
    </form>
  );
}
