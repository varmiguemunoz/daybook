import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DayLoad, InsightScope, InsightTask, Insights } from '@daybook/domain';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { DueBadge, StatusIcon } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { formatDate, parseDate, today, weekdayName } from '@/modules/core/utils/dates';
import { taskCount } from '@/modules/core/i18n/vocab-names';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import type { TaskFocus } from '@/modules/tasks/lib/task-focus';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { StatButton } from './StatButton';

interface Props {
  insights: Insights;
  scope: InsightScope;
  meId: string;
  onNewTask: () => void;
}

function WeekAgenda({ loads }: { loads: DayLoad[] }) {
  const navigate = useNavigate();
  const busiest = Math.max(1, ...loads.map(load => load.count));

  return (
    <ol className="agenda" aria-label={translate('home.nextDays')}>
      {loads.map((load, index) => {
        const date = parseDate(load.date) ?? today();
        const name = index === 0 ? translate('home.today') : weekdayName(date.getDay(), 'long');
        return (
          <li key={load.date}>
            <button
              type="button"
              className={`agenda-row ${index === 0 ? 'today' : ''} ${load.count === 0 ? 'empty' : ''}`.replace(/\s+/g, ' ').trim()}
              aria-label={translate('home.dayLoad', { day: name, count: load.count, hours: load.hours })}
              onClick={() => navigate(`/calendar?date=${load.date}&mode=week`, { viewTransition: true })}
            >
              <span className="agenda-day">{name}</span>
              <span className="agenda-date numeral">{formatDate(load.date)}</span>
              <span className="agenda-track" aria-hidden="true">
                <i style={{ inlineSize: `${(load.count / busiest) * 100}%` }} />
              </span>
              <span className="agenda-count">{taskCount(load.count)}</span>
              <span className="agenda-hours">{load.hours > 0 ? translate('home.hours', { hours: load.hours }) : ''}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function DueList({ tasks }: { tasks: InsightTask[] }) {
  const openTask = useTaskUi(state => state.openTask);
  return (
    <ul className="due-list">
      {tasks.map(task => (
        <li key={task.id}>
          <button type="button" className="due-row" data-task-id={task.id} onClick={() => openTask(task.id)}>
            <StatusIcon status={task.status} />
            <span className="key">{task.key}</span>
            <span className="trunc grow">{task.title}</span>
            <DueBadge task={task} withIcon={false} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function DayPanel({ insights, scope, meId, onNewTask }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const { dueToday, overdue, urgentNoDate, pressing } = insights.day;
  const show = (focus: TaskFocus) => showTasks({ focus, assignee: scope === 'me' ? [meId] : [] });

  return (
    <section className="panel home-day" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate(scope === 'me' ? 'home.dayTitleMe' : 'home.dayTitleTeam')}</h2>
      </div>
      <div className="stat-row">
        <StatButton value={dueToday} label={translate('home.dueToday')} tone="warn" onClick={() => show('due-today')} />
        <StatButton value={overdue} label={translate('home.overdue')} tone="bad" onClick={() => show('overdue')} />
        <StatButton value={urgentNoDate} label={translate('home.urgentNoDate')} tone="warn" onClick={() => show('urgent-no-date')} />
      </div>
      {pressing.length ? (
        <DueList tasks={pressing} />
      ) : (
        <EmptyState
          icon="sun"
          title={translate('home.dayEmptyTitle')}
          text={translate('home.dayEmptyText')}
          className="sm"
          level={3}
          action={
            <button type="button" className="btn btn-secondary btn-sm" onClick={onNewTask}>
              {translate('home.newTask')}
            </button>
          }
        />
      )}
      <h3 className="home-sub">{translate('home.nextDays')}</h3>
      <WeekAgenda loads={insights.week} />
    </section>
  );
}
