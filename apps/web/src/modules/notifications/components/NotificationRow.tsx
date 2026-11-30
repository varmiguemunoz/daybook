import type { Member, Notification, Task } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { translate } from '@/modules/core/i18n/i18n';
import { formatDateTime, timeAgo } from '@/modules/core/utils/dates';

const TYPE_ICON: Record<Notification['type'], string> = {
  mention: 'at-sign',
  assign: 'user',
  comment: 'message-square',
  update: 'pencil',
};

interface Props {
  notification: Notification;
  actor?: Member;
  task?: Task;
  rovingProps: Record<string, unknown>;
  onOpen: (notification: Notification) => void;
}

function summary(notification: Notification, task?: Task): string {
  if (!task) return notification.text;
  return translate(`notifications.types.${notification.type}`, { task: task.key });
}

export function NotificationRow({ notification, actor, task, rovingProps, onOpen }: Props) {
  const at = new Date(notification.at);
  return (
    <li>
      <button type="button" className={`nrow ${notification.read ? '' : 'unread'}`.trim()} {...rovingProps} onClick={() => onOpen(notification)}>
        <span className="picon" style={{ ['--c' as string]: 'var(--gray)' }}>
          <Icon name={TYPE_ICON[notification.type]} size={14} />
        </span>
        <span className="grow nrow-body">
          <span>
            <b>{actor?.name ?? translate('notifications.someone')}</b> <span className="muted">{summary(notification, task)}</span>
            {task && <span className="nrow-task trunc"> · {task.title}</span>}
          </span>
          {notification.snippet && <span className="muted trunc nrow-snippet">{notification.snippet}</span>}
          <time className="faint nrow-time" dateTime={at.toISOString()} title={formatDateTime(notification.at)}>
            {timeAgo(notification.at)}
          </time>
        </span>
        {!notification.read && <span className="nrow-dot" role="img" aria-label={translate('notifications.unreadDot')} />}
      </button>
    </li>
  );
}
