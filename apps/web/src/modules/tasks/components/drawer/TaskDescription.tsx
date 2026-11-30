import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { Task } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';
import { isSaveShortcut } from '@/modules/core/utils/keyboard';
import { MarkdownBody } from '@/modules/notes/components/MarkdownView';
import { useUpdateTask } from '../../services/queries';
import { descriptionMarkdown } from '../../lib/html-to-markdown';

const keepFocus = (event: MouseEvent) => event.preventDefault();

interface EditorProps {
  initial: string;
  labelId: string;
  onSave: (value: string, restoreFocus: boolean) => void;
  onCancel: () => void;
}

function EditorBar({ hintId, onCancel, onSave }: { hintId: string; onCancel: () => void; onSave: () => void }) {
  return (
    <div className="td-desc-bar">
      <span id={hintId} className="td-hint">
        {translate('drawer.descriptionHint')}
      </span>
      <span className="sp" />
      <button type="button" className="btn btn-ghost btn-sm" onMouseDown={keepFocus} onClick={onCancel}>
        {translate('drawer.cancel')}
      </button>
      <button type="button" className="btn btn-primary btn-sm" onMouseDown={keepFocus} onClick={onSave}>
        {translate('drawer.save')}
      </button>
    </div>
  );
}

function DescriptionEditor({ initial, labelId, onSave, onCancel }: EditorProps) {
  const [value, setValue] = useState(initial);
  const closed = useRef(false);
  const hintId = useId();

  // Blur fires after a button click or a shortcut, so the editor closes only once.
  function closeOnce(close: () => void) {
    if (closed.current) return;
    closed.current = true;
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (isSaveShortcut(event)) {
      event.preventDefault();
      closeOnce(() => onSave(value, true));
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOnce(onCancel);
    }
  }

  return (
    <div className="td-desc-edit">
      <textarea
        className="textarea td-desc-input"
        value={value}
        onChange={event => setValue(event.target.value)}
        onBlur={() => closeOnce(() => onSave(value, false))}
        onKeyDown={onKeyDown}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        placeholder={translate('drawer.descriptionEmpty')}
        autoFocus
      />
      <EditorBar hintId={hintId} onCancel={() => closeOnce(onCancel)} onSave={() => closeOnce(() => onSave(value, true))} />
    </div>
  );
}

function DescriptionView({ markdown, onEdit }: { markdown: string; onEdit: () => void }) {
  if (!markdown.trim()) {
    return (
      <button type="button" className="td-desc-empty" onClick={onEdit}>
        {translate('drawer.descriptionEmpty')}
      </button>
    );
  }

  function editUnlessLink(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest('a, input') || window.getSelection()?.toString()) return;
    onEdit();
  }

  return (
    <div className="td-desc" onClick={editUnlessLink}>
      <MarkdownBody body={markdown} />
    </div>
  );
}

export function TaskDescription({ task }: { task: Task }) {
  const update = useUpdateTask();
  const [editing, setEditing] = useState(false);
  const labelId = useId();
  const section = useRef<HTMLElement>(null);
  const markdown = descriptionMarkdown(task.description);

  function close(restoreFocus: boolean) {
    setEditing(false);
    if (restoreFocus) requestAnimationFrame(() => section.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }));
  }

  function save(value: string, restoreFocus: boolean) {
    close(restoreFocus);
    const next = value.trim();
    if (next !== markdown.trim()) update.mutate({ id: task.id, patch: { description: next } });
  }

  return (
    <section ref={section} className="td-sec" aria-labelledby={labelId}>
      <div className="td-sec-h">
        <h2 id={labelId}>{translate('drawer.description')}</h2>
        {!editing && markdown.trim() && (
          <button
            type="button"
            className="ibtn ibtn-sm"
            onClick={() => setEditing(true)}
            aria-label={translate('drawer.editDescription')}
            data-tip={translate('drawer.editDescription')}
          >
            <Icon name="pencil" size={13} />
          </button>
        )}
      </div>
      {editing ? (
        <DescriptionEditor initial={markdown} labelId={labelId} onSave={save} onCancel={() => close(true)} />
      ) : (
        <DescriptionView markdown={markdown} onEdit={() => setEditing(true)} />
      )}
    </section>
  );
}
