import { Icon } from '../../core/components/Icon';
import { timeAgo } from '../../core/utils/dates';
import { translate } from '@/modules/core/i18n/i18n';
import type { NoteEditorState } from '../hooks/use-note-editor';

export function NoteConflict({ editor }: { editor: NoteEditorState }) {
  if (!editor.conflict) return null;
  return (
    <div className="note-conflict" role="alert">
      <Icon name="triangle-alert" size={16} />
      <p>{translate('notesUi.conflict', { time: timeAgo(editor.conflict.updatedAt) })}</p>
      <div className="note-conflict-acts">
        <button type="button" className="btn btn-secondary btn-sm" onClick={editor.takeTheirs}>
          {translate('notesUi.useTheirs')}
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={editor.keepMine} disabled={editor.saving}>
          {translate('notesUi.keepMine')}
        </button>
      </div>
    </div>
  );
}
