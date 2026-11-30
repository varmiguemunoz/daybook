import type { Folder, Note } from '@daybook/domain';
import { Icon } from '../../core/components/Icon';
import { showToast } from '../../core/components/Toast';
import { useSaveNote } from '../services/queries';
import type { NoteEditorState } from '../hooks/use-note-editor';
import { exportMarkdown } from '../lib/export-markdown';
import { folderPath } from '../lib/folder-tree';
import { translate } from '@/modules/core/i18n/i18n';
import { FolderPicker } from './FolderPicker';

interface Props {
  note: Note;
  folders: Folder[];
  editor: NoteEditorState;
  focusTitle: boolean;
  onDone: () => void;
  onDelete: () => void;
  onBack: () => void;
}

function Location({ note, folders }: Pick<Props, 'note' | 'folders'>) {
  const path = folderPath(folders, note.folderId);
  const save = useSaveNote();
  const onMove = (folderId: string | null) =>
    save.mutate({ id: note.id, patch: { folderId } }, { onError: () => showToast(translate('notesUi.noteMoveFailed'), 'error') });
  return (
    <FolderPicker label={translate('notesUi.moveNote')} folders={folders} value={note.folderId} onSelect={onMove} className="note-loc">
      <Icon name={path.length ? 'folder' : 'inbox'} size={13} />
      <span className="trunc">{path.length ? path.map(folder => folder.name).join(' / ') : translate('notesUi.noFolder')}</span>
      <Icon name="chevron-down" size={12} />
    </FolderPicker>
  );
}

function Actions({ note, editor, onDone, onDelete }: Pick<Props, 'note' | 'editor' | 'onDone' | 'onDelete'>) {
  return (
    <div className="note-acts">
      <span className={`note-status ${editor.dirty ? 'dirty' : ''}`.trim()} role="status" aria-live="polite">
        {editor.status}
      </span>
      {editor.editing ? (
        <button type="button" className="btn btn-primary btn-sm" onClick={onDone} disabled={editor.saving}>
          <Icon name="check" size={14} />
          {translate('notesUi.done')}
        </button>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={editor.start}>
          <Icon name="pencil" size={14} />
          {translate('notesUi.edit')}
        </button>
      )}
      <button type="button" className="ibtn ibtn-sm" onClick={() => exportMarkdown(note)} aria-label={translate('notesUi.download')} data-tip={translate('notesUi.downloadTip')}>
        <Icon name="download" size={15} />
      </button>
      <button type="button" className="ibtn ibtn-sm" onClick={onDelete} aria-label={translate('notesUi.deleteNote')} data-tip={translate('notesUi.deleteNote')}>
        <Icon name="trash-2" size={15} />
      </button>
    </div>
  );
}

export function NoteHeader({ note, folders, editor, focusTitle, onDone, onDelete, onBack }: Props) {
  return (
    <header className="note-h">
      <div className="note-bar">
        <button type="button" className="ibtn ibtn-sm notes-back" onClick={onBack} aria-label={translate('notesUi.back')}>
          <Icon name="arrow-left" size={16} />
        </button>
        <Location note={note} folders={folders} />
        <Actions note={note} editor={editor} onDone={onDone} onDelete={onDelete} />
      </div>
      {editor.editing ? (
        <input
          className="note-title-in"
          aria-label={translate('notesUi.titleLabel')}
          value={editor.draft.title}
          onChange={event => editor.change({ title: event.target.value })}
          maxLength={200}
          autoFocus={focusTitle}
          onFocus={event => focusTitle && event.currentTarget.select()}
          onKeyDown={event => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            event.currentTarget.closest('.notes-pane')?.querySelector('textarea')?.focus();
          }}
        />
      ) : (
        <h1 className="note-title" onDoubleClick={editor.start}>
          {note.title}
        </h1>
      )}
    </header>
  );
}
