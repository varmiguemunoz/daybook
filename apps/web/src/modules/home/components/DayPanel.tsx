import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task } from '@daybook/domain';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { DueBadge, StatusIcon } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { parseDate, today, weekdayName } from '@/modules/core/utils/dates';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import type { TaskFocus } from '@/modules/tasks/lib/task-focus';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';
import { focusTasks, weekLoad, type DayLoad, type Scope } from '../lib/insights';
import { StatButton } from './StatButton';

interface Props {
  tasks: Task[];
  scope: Scope;
  meId: string;
  onNewTask: () => void;
}

const LIST_SIZE = 5;

function WeekStrip({ loads }: { loads: DayLoad[] }) {
  const navigate = useNavigate();
  const busiest = Math.max(1, ...loads.map(load => load.count));

  return (
    <ol className="week-strip" aria-label={translate('home.nextDays')}>
      {loads.map((load, index) => {
        const date = parseDate(load.date) ?? today();
        const name = index === 0 ? translate('focus.due-today') : weekdayName(date.getDay(), 'long');
        return (
          <li key={load.date}>
            <button
              type="button"
              className={`week-day ${index === 0 ? 'today' : ''}`.trim()}
              style={{ ['--load' as string]: load.count / busiest }}
              aria-label={translate('home.dayLoad', { day: name, count: load.count, hours: load.hours })}
              onClick={() => navigate(`/calendar?date=${load.date}&mode=week`, { viewTransition: true })}
            >
              <span className="week-name">{weekdayName(date.getDay())}</span>
              <span className="week-num numeral">{date.getDate()}</span>
              <span className="week-meter" aria-hidden="true">
                <i />
              </span>
              <span className="week-count">{load.count}</span>
              {load.hours > 0 && <span className="week-hours">{translate('home.hours', { hours: load.hours })}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function DueList({ tasks }: { tasks: Task[] }) {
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

export function DayPanel({ tasks, scope, meId, onNewTask }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const day = today();
  const overdue = focusTasks(tasks, 'overdue', day);
  const dueToday = focusTasks(tasks, 'due-today', day);
  const urgent = focusTasks(tasks, 'urgent-no-date', day);
  const pressing = [...overdue, ...dueToday].slice(0, LIST_SIZE);
  const show = (focus: TaskFocus) => showTasks({ focus, assignee: scope === 'me' ? [meId] : [] });

  return (
    <section className="panel home-day" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate(scope === 'me' ? 'home.dayTitleMe' : 'home.dayTitleTeam')}</h2>
      </div>
      <div className="stat-row">
        <StatButton value={dueToday.length} label={translate('home.dueToday')} tone="warn" onClick={() => show('due-today')} />
        <StatButton value={overdue.length} label={translate('home.overdue')} tone="bad" onClick={() => show('overdue')} />
        <StatButton value={urgent.length} label={translate('home.urgentNoDate')} tone="warn" onClick={() => show('urgent-no-date')} />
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
      <WeekStrip loads={weekLoad(tasks, day)} />
    </section>
  );
}
