import { useId } from 'react';
import type { Task, TaskStatus } from '@daybook/domain';
import { StatusIcon } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { statusName } from '@/modules/core/i18n/vocab-names';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import { STALE_AFTER_DAYS } from '@/modules/tasks/lib/task-focus';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { daysSince, staleTasks, statusCounts, type Scope } from '../lib/insights';
import { ChartTable } from './charts/ChartTable';

interface Props {
  tasks: Task[];
  scope: Scope;
  meId: string;
}

const STALE_LIST_SIZE = 4;
const MIN_LABEL_SHARE = 0.08;

function FlowBar({ counts, total, onPick }: { counts: Array<{ status: TaskStatus; count: number }>; total: number; onPick: (status: TaskStatus) => void }) {
  return (
    <div className="flow-bar">
      {counts.map(({ status, count }, index) =>
        count > 0 ? (
          <button
            key={status}
            type="button"
            className={`flow-seg flow-${index + 1}`}
            style={{ flexGrow: count }}
            title={`${statusName(status)}: ${count}`}
            aria-label={`${statusName(status)}: ${count}`}
            onClick={() => onPick(status)}
          >
            {count / total >= MIN_LABEL_SHARE && <span className="numeral">{count}</span>}
          </button>
        ) : null,
      )}
    </div>
  );
}

function StaleList({ tasks }: { tasks: Task[] }) {
  const openTask = useTaskUi(state => state.openTask);
  if (!tasks.length) return <p className="home-note">{translate('home.staleEmpty')}</p>;
  return (
    <ul className="due-list">
      {tasks.slice(0, STALE_LIST_SIZE).map(task => (
        <li key={task.id}>
          <button type="button" className="due-row" data-task-id={task.id} onClick={() => openTask(task.id)}>
            <StatusIcon status={task.status} />
            <span className="key">{task.key}</span>
            <span className="trunc grow">{task.title}</span>
            <span className="stale-age">{translate('home.staleDays', { days: daysSince(task.updatedAt) })}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function FlowPanel({ tasks, scope, meId }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const counts = statusCounts(tasks);
  const total = counts.reduce((sum, entry) => sum + entry.count, 0);
  const wip = counts.filter(entry => entry.status === 'progress' || entry.status === 'review').reduce((sum, entry) => sum + entry.count, 0);
  const stale = staleTasks(tasks);
  const assignee = scope === 'me' ? [meId] : [];
  const pick = (status: TaskStatus) => showTasks({ status: [status], assignee });
  const label = translate('home.flowChart');

  return (
    <section className="panel home-flow" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.flowTitle')}</h2>
        <span className="flow-wip">
          <span className="numeral">{wip}</span> {translate('home.wip')}
        </span>
      </div>
      {total > 0 && (
        <figure className="flow-figure" aria-label={label}>
          <FlowBar counts={counts} total={total} onPick={pick} />
          <ul className="flow-legend">
            {counts.map(({ status, count }, index) => (
              <li key={status}>
                <button type="button" onClick={() => pick(status)} aria-label={translate('home.showList', { count, name: statusName(status) })}>
                  <i className={`flow-swatch flow-${index + 1}`} aria-hidden="true" />
                  {statusName(status)}
                  <span className="numeral">{count}</span>
                </button>
              </li>
            ))}
          </ul>
          <ChartTable caption={translate('home.tableCaption', { name: label })} headers={[translate('home.status'), translate('home.count')]} rows={counts.map(entry => [statusName(entry.status), entry.count])} />
        </figure>
      )}
      <div className="home-sub-row">
        <h3 className="home-sub">{translate('home.staleTitle')}</h3>
        {stale.length > STALE_LIST_SIZE && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => showTasks({ focus: 'stale', assignee })}>
            {translate('home.seeAll')} <span className="numeral">{stale.length}</span>
          </button>
        )}
      </div>
      <p className="home-note">{translate('home.staleHint', { days: STALE_AFTER_DAYS })}</p>
      <StaleList tasks={stale} />
    </section>
  );
}
