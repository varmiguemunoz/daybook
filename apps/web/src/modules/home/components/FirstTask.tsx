import { EmptyState } from '@/modules/core/components/EmptyState';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';

export function FirstTask({ onNewTask }: { onNewTask: () => void }) {
  return (
    <section className="panel home-first">
      <EmptyState
        icon="sparkles"
        title={translate('home.firstTitle')}
        text={translate('home.firstText')}
        action={
          <button type="button" className="btn btn-primary" onClick={onNewTask}>
            <Icon name="plus" size={14} />
            {translate('home.newTask')}
          </button>
        }
      />
    </section>
  );
}
