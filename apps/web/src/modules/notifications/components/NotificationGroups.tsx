import type { Member, Notification, Task } from '@daybook/domain';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { useRovingList } from '@/modules/core/hooks/use-roving-list';
import { translate } from '@/modules/core/i18n/i18n';
import { dayBucket } from '@/modules/core/utils/dates';
import { NotificationRow } from './NotificationRow';

interface Props {
  notifications: Notification[];
  members: Member[];
  tasks: Task[];
  unreadOnly: boolean;
  onOpen: (notification: Notification) => void;
}

function byDay(notifications: Notification[]): Map<string, Notification[]> {
  const buckets = new Map<string, Notification[]>();
  for (const notification of notifications) {
    const key = dayBucket(notification.at);
    buckets.set(key, [...(buckets.get(key) ?? []), notification]);
  }
  return buckets;
}

export function NotificationGroups({ notifications, members, tasks, unreadOnly, onOpen }: Props) {
  const roving = useRovingList(notifications.map(notification => notification.id));
  const memberById = new Map(members.map(member => [member.id, member]));
  const taskById = new Map(tasks.map(task => [task.id, task]));

  if (!notifications.length) {
    return (
      <div className="panel">
        <EmptyState icon="bell-off" title={translate('notifications.caughtUp')} text={translate(unreadOnly ? 'notifications.allRead' : 'notifications.willNotify')} />
      </div>
    );
  }

  return (
    <div {...roving.containerProps}>
      {[...byDay(notifications).entries()].map(([day, entries]) => (
        <section key={day} aria-label={day}>
          <h2 className="day-h">{day}</h2>
          <ol className="panel nlist">
            {entries.map(notification => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                actor={notification.actorId ? memberById.get(notification.actorId) : undefined}
                task={notification.taskId ? taskById.get(notification.taskId) : undefined}
                rovingProps={roving.itemProps(notification.id)}
                onOpen={onOpen}
              />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
