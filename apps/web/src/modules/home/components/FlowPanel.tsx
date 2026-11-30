import { useId } from 'react';
import { STALE_AFTER_DAYS, type InsightScope, type InsightTask, type Insights, type TaskStatus } from '@daybook/domain';
import { StatusIcon } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { statusName } from '@/modules/core/i18n/vocab-names';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { ChartTable } from './charts/ChartTable';

interface Props {
  flow: Insights['flow'];
  scope: InsightScope;
  meId: string;
}

const DAY_MS = 86_400_000;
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

function daysSince(timestamp: number): number {
  return Math.floor((Date.now() - timestamp) / DAY_MS);
}

function StaleList({ tasks }: { tasks: InsightTask[] }) {
  const openTask = useTaskUi(state => state.openTask);
  if (!tasks.length) return <p className="home-note">{translate('home.staleEmpty')}</p>;
  return (
    <ul className="due-list">
      {tasks.map(task => (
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

type StatusCount = Insights['flow']['counts'][number];

function FlowFigure({ counts, onPick }: { counts: StatusCount[]; onPick: (status: TaskStatus) => void }) {
  const total = counts.reduce((sum, entry) => sum + entry.count, 0);
  const label = translate('home.flowChart');
  if (total === 0) return null;
  return (
    <figure className="flow-figure" aria-label={label}>
      <FlowBar counts={counts} total={total} onPick={onPick} />
      <ul className="flow-legend">
        {counts.map(({ status, count }, index) => (
          <li key={status}>
            <button type="button" onClick={() => onPick(status)} aria-label={translate('home.showList', { count, name: statusName(status) })}>
              <i className={`flow-swatch flow-${index + 1}`} aria-hidden="true" />
              {statusName(status)}
              <span className="numeral">{count}</span>
            </button>
          </li>
        ))}
      </ul>
      <ChartTable
        caption={translate('home.tableCaption', { name: label })}
        headers={[translate('home.status'), translate('home.count')]}
        rows={counts.map(entry => [statusName(entry.status), entry.count])}
      />
    </figure>
  );
}

function StaleSection({ flow, onSeeAll }: { flow: Insights['flow']; onSeeAll: () => void }) {
  return (
    <>
      <div className="home-sub-row">
        <h3 className="home-sub">{translate('home.staleTitle')}</h3>
        {flow.staleCount > flow.stale.length && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSeeAll}>
            {translate('home.seeAll')} <span className="numeral">{flow.staleCount}</span>
          </button>
        )}
      </div>
      <p className="home-note">{translate('home.staleHint', { days: STALE_AFTER_DAYS })}</p>
      <StaleList tasks={flow.stale} />
    </>
  );
}

export function FlowPanel({ flow, scope, meId }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const assignee = scope === 'me' ? [meId] : [];

  return (
    <section className="panel home-flow" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.flowTitle')}</h2>
        <span className="flow-wip">
          <span className="numeral">{flow.wip}</span> {translate('home.wip')}
        </span>
      </div>
      <FlowFigure counts={flow.counts} onPick={status => showTasks({ status: [status], assignee })} />
      <StaleSection flow={flow} onSeeAll={() => showTasks({ focus: 'stale', assignee })} />
    </section>
  );
}
