import type { Activity, Member, Task } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { translate } from '@/modules/core/i18n/i18n';
import { formatDateTime, timeAgo } from '@/modules/core/utils/dates';

interface EntryProps {
  entry: Activity;
  actor?: Member;
  task?: Task;
  meId?: string;
  rovingProps: Record<string, unknown>;
  onOpen: (taskId: string) => void;
}

function actorName(actor: Member | undefined, meId?: string): string {
  if (actor && actor.id === meId) return translate('activity.you');
  return actor?.name ?? translate('activity.someone');
}

function Subject({ entry, task }: { entry: Activity; task?: Task }) {
  if (!task) return <span className="obj gone">{entry.detail}</span>;
  return (
    <span className="obj">
      <span className="key">{task.key}</span> {task.title}
    </span>
  );
}

export function ActivityEntry({ entry, actor, task, meId, rovingProps, onOpen }: EntryProps) {
  const at = new Date(entry.at);
  return (
    <li>
      <button
        type="button"
        className="fitem"
        {...rovingProps}
        aria-disabled={!task}
        title={task ? translate('activity.openTask', { key: task.key }) : translate('activity.removedTask')}
        onClick={() => task && onOpen(task.id)}
      >
        <Avatar member={actor} className="sm" tip={false} />
        <span className="grow fitem-text">
          <b>{actorName(actor, meId)}</b> <span className="muted">{translate(`activity.verbs.${entry.verb}`)}</span> <Subject entry={entry} task={task} />
          {entry.via === 'mcp' && <span className="fitem-via"> · {translate('activity.viaAssistant')}</span>}
        </span>
        <time dateTime={at.toISOString()} title={formatDateTime(entry.at)}>
          {timeAgo(entry.at)}
        </time>
      </button>
    </li>
  );
}
