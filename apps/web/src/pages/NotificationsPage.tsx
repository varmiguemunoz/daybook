import { useState } from 'react';
import { PageHeader } from '@/modules/core/components/PageHeader';
import { ErrorState } from '@/modules/core/components/ViewState';
import { translate } from '@/modules/core/i18n/i18n';
import { useTasks } from '@/modules/tasks/services/queries';
import type { Notification } from '@daybook/domain';
import { Icon } from '../modules/core/components/Icon';
import { ViewSkeleton } from '@/modules/core/components/ViewState';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '../modules/notifications/services/queries';
import { useMembers } from '../modules/members/services/queries';
import { useTaskUi } from '../modules/tasks/states/task-ui-store';
import { NotificationGroups } from '../modules/notifications/components/NotificationGroups';

function NotificationActions({ unreadOnly, onUnreadOnly }: { unreadOnly: boolean; onUnreadOnly: (value: boolean) => void }) {
  const { data: unread = [] } = useNotifications(true);
  const markAll = useMarkAllNotificationsRead();

  return (
    <>
      <div className="seg" role="group" aria-label={translate('notifications.show')}>
        <button type="button" className={unreadOnly ? '' : 'on'} aria-pressed={!unreadOnly} onClick={() => onUnreadOnly(false)}>
          {translate('notifications.all')}
        </button>
        <button type="button" className={unreadOnly ? 'on' : ''} aria-pressed={unreadOnly} onClick={() => onUnreadOnly(true)}>
          {translate('notifications.unread')}
          {unread.length > 0 && <span className="num numeral"> {unread.length}</span>}
        </button>
      </div>
      <button className="btn btn-secondary" type="button" onClick={() => markAll.mutate()} disabled={markAll.isPending || unread.length === 0}>
        <Icon name="check-check" size={14} />
        {translate('notifications.markAll')}
      </button>
    </>
  );
}

export function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data: notifications = [], isLoading, error } = useNotifications(unreadOnly);
  const { data: members = [] } = useMembers();
  const { data: tasks = [] } = useTasks();
  const markRead = useMarkNotificationRead();
  const openTask = useTaskUi(state => state.openTask);

  function open(notification: Notification) {
    if (!notification.read) markRead.mutate(notification.id);
    if (notification.taskId) openTask(notification.taskId);
  }

  return (
    <div className="page feed-page">
      <PageHeader
        title={translate('notifications.title')}
        subtitle={translate('notifications.subtitle')}
        action={<NotificationActions unreadOnly={unreadOnly} onUnreadOnly={setUnreadOnly} />}
      />
      {error && <ErrorState />}
      {isLoading ? (
        <ViewSkeleton variant="feed" />
      ) : (
        <NotificationGroups notifications={notifications} members={members} tasks={tasks} unreadOnly={unreadOnly} onOpen={open} />
      )}
    </div>
  );
}
