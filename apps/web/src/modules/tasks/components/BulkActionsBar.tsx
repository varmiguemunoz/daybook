import { useState } from 'react';
import type { BulkTaskPatch, Member } from '@daybook/domain';
import { ConfirmDialog } from '../../core/components/ConfirmDialog';
import { Icon } from '../../core/components/Icon';
import { OptionMenu } from '../../core/components/OptionMenu';
import { showToast } from '../../core/components/Toast';
import { UNASSIGNED } from '../../views/lib/view-model';
import { useDeleteTasks, useUpdateTasks } from '../services/queries';
import { assigneeOptions, priorityOptions, statusOptions } from './task-options';
import { translate } from '@/modules/core/i18n/i18n';
import { taskCount } from '@/modules/core/i18n/vocab-names';

interface Props {
  ids: string[];
  members: Member[];
  onClear: () => void;
}

function useBulkActions(ids: string[], onClear: () => void) {
  const update = useUpdateTasks();
  const remove = useDeleteTasks();

  function apply(patch: BulkTaskPatch) {
    update
      .mutateAsync({ ids, patch })
      .then(() => showToast(translate('tasks.updatedCount', { count: taskCount(ids.length) }), 'success'))
      .catch(() => undefined);
  }

  function destroy() {
    const count = ids.length;
    onClear();
    remove
      .mutateAsync(ids)
      .then(() => showToast(translate('tasks.deletedCount', { count: taskCount(count) }), 'success'))
      .catch(() => undefined);
  }

  return { apply, destroy };
}

function BulkFieldMenus({ members, onApply }: { members: Member[]; onApply: (patch: BulkTaskPatch) => void }) {
  return (
    <>
      <OptionMenu label={translate('tasks.setStatus')} options={statusOptions()} onSelect={status => onApply({ status })} className="btn btn-sm">
        <Icon name="circle-dot" size={14} />
        {translate('group.status')}
      </OptionMenu>
      <OptionMenu label={translate('tasks.setPriority')} options={priorityOptions()} onSelect={priority => onApply({ priority })} className="btn btn-sm">
        <Icon name="flag" size={14} />
        {translate('group.priority')}
      </OptionMenu>
      <OptionMenu
        label={translate('tasks.assign')}
        options={assigneeOptions(members)}
        onSelect={id => onApply({ assigneeId: id === UNASSIGNED ? null : id })}
        className="btn btn-sm"
      >
        <Icon name="user-round" size={14} />
        {translate('tasks.assign')}
      </OptionMenu>
    </>
  );
}

export function BulkActionsBar({ ids, members, onClear }: Props) {
  const { apply, destroy } = useBulkActions(ids, onClear);
  const [confirming, setConfirming] = useState(false);

  if (!ids.length) return null;

  return (
    <div className="bulkbar enter" role="toolbar" aria-label={translate('tasks.bulkActions')}>
      <span className="num">{translate('tasks.selectedCount', { count: ids.length })}</span>
      <span className="sep" />
      <BulkFieldMenus members={members} onApply={apply} />
      <span className="sep" />
      <button className="btn btn-sm" type="button" onClick={() => setConfirming(true)}>
        <Icon name="trash-2" size={14} />
        {translate('dialog.delete')}
      </button>
      <button className="btn btn-sm" type="button" onClick={onClear} aria-label={translate('tasks.clearSelection')}>
        <Icon name="x" size={14} />
      </button>
      <ConfirmDialog
        open={confirming}
        title={translate('tasks.deleteCount', { count: taskCount(ids.length) })}
        message={translate('tasks.deleteWarning', { count: taskCount(ids.length) })}
        onConfirm={() => {
          setConfirming(false);
          destroy();
        }}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
