import type { Activity, Member, Task } from '@daybook/domain';
import { useRovingList } from '@/modules/core/hooks/use-roving-list';
import { translate } from '@/modules/core/i18n/i18n';
import { dayBucket } from '@/modules/core/utils/dates';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { ActivityEntry } from './ActivityList';

interface Props {
  activity: Activity[];
  members: Member[];
  tasks: Task[];
  meId?: string;
}

function groupByDay(entries: Activity[]): Array<[string, Activity[]]> {
  const groups = new Map<string, Activity[]>();
  for (const entry of entries) {
    const key = dayBucket(entry.at);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()];
}

export function ActivityFeedBody({ activity, members, tasks, meId }: Props) {
  const openTask = useTaskUi(state => state.openTask);
  const roving = useRovingList(activity.map(entry => entry.id));
  const memberById = new Map(members.map(member => [member.id, member]));
  const taskById = new Map(tasks.map(task => [task.id, task]));

  return (
    <div className="feed-days" {...roving.containerProps}>
      {groupByDay(activity).map(([day, entries]) => (
        <section key={day} className="feed-day" aria-label={translate('activity.feedLabel', { day })}>
          <h2 className="day-h">{day}</h2>
          <ol className="feed lined">
            {entries.map(entry => (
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
        </section>
      ))}
    </div>
  );
}
