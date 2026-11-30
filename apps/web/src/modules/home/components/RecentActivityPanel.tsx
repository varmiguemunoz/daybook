import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { Activity, Member, Task } from '@daybook/domain';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { useRovingList } from '@/modules/core/hooks/use-roving-list';
import { translate } from '@/modules/core/i18n/i18n';
import { ActivityEntry } from '@/modules/activity/components/ActivityList';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';

interface Props {
  activity: Activity[];
  members: Member[];
  tasks: Task[];
  meId: string;
}

const SIZE = 6;

export function RecentActivityPanel({ activity, members, tasks, meId }: Props) {
  const headingId = useId();
  const openTask = useTaskUi(state => state.openTask);
  const recent = activity.slice(0, SIZE);
  const roving = useRovingList(recent.map(entry => entry.id));
  const memberById = new Map(members.map(member => [member.id, member]));
  const taskById = new Map(tasks.map(task => [task.id, task]));

  return (
    <section className="panel home-activity" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.activityTitle')}</h2>
        <div className="acts">
          <Link className="btn btn-sm btn-ghost" to="/activity" viewTransition>
            {translate('home.seeActivity')}
          </Link>
        </div>
      </div>
      {recent.length === 0 ? (
        <EmptyState icon="activity" title={translate('activity.emptyTitle')} text={translate('home.activityEmptyText')} className="sm" level={3} />
      ) : (
        <ol className="panel-b feed lined" {...roving.containerProps}>
          {recent.map(entry => (
            <ActivityEntry
              key={entry.id}
              entry={entry}
              actor={entry.actorId ? memberById.get(entry.actorId) : undefined}
              task={entry.taskId ? taskById.get(entry.taskId) : undefined}
              meId={meId}
              rovingProps={roving.itemProps(entry.id)}
              onOpen={openTask}
            />
          ))}
        </ol>
      )}
    </section>
  );
}
