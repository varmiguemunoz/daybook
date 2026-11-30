import { Icon } from '../../core/components/Icon';
import type { TaskDefaults } from '../../views/lib/view-model';
import { useTaskUi } from '../states/task-ui-store';
import { translate } from '@/modules/core/i18n/i18n';

export function NewTaskButton({ defaults }: { defaults?: TaskDefaults }) {
  const openComposer = useTaskUi(state => state.openComposer);

  return (
    <button className="btn btn-primary" type="button" onClick={() => openComposer(defaults)}>
      <Icon name="plus" size={14} />
      {translate('tasks.newTask')}
    </button>
  );
}
