import { useId } from 'react';
import type { Task } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { getLocale, translate } from '@/modules/core/i18n/i18n';
import { formatDate, parseDate, today, weekdayName } from '@/modules/core/utils/dates';
import { closedPerDay, cycleTime, weekOverWeek, type DailyCount } from '../lib/insights';
import { ChartTable } from './charts/ChartTable';
import { ColumnChart, type Column } from './charts/ColumnChart';

function oneDecimal(value: number): string {
  return new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value);
}

function toColumns(series: DailyCount[]): Column[] {
  return series.map((entry, index) => {
    const date = parseDate(entry.date) ?? today();
    const day = formatDate(entry.date);
    return {
      key: entry.date,
      label: weekdayName(date.getDay()).charAt(0),
      value: entry.count,
      current: index >= series.length - 7,
      tooltip: translate('home.closedOn', { day, count: entry.count }),
    };
  });
}

function Delta({ current, previous }: { current: number; previous: number }) {
  const delta = current - previous;
  if (delta === 0) return <span className="delta">{translate('home.deltaSame')}</span>;
  return (
    <span className={`delta ${delta > 0 ? 'up' : 'down'}`}>
      <Icon name={delta > 0 ? 'trending-up' : 'trending-down'} size={13} />
      {translate('home.delta', { delta: `${delta > 0 ? '+' : '−'}${Math.abs(delta)}` })}
    </span>
  );
}

function CycleTime({ tasks }: { tasks: Task[] }) {
  const cycle = cycleTime(tasks);
  if (!cycle.sample) return <p className="home-note">{translate('home.cycleEmpty')}</p>;
  return (
    <div className="cycle">
      <div className="cycle-stat">
        <span className="stat-label">{translate('home.median')}</span>
        <span className="cycle-value numeral">{translate('home.daysValue', { value: oneDecimal(cycle.median) })}</span>
      </div>
      <div className="cycle-stat">
        <span className="stat-label">{translate('home.p75')}</span>
        <span className="cycle-value numeral">{translate('home.daysValue', { value: oneDecimal(cycle.p75) })}</span>
      </div>
      <p className="home-note">{translate('home.cycleHint', { count: cycle.sample })}</p>
    </div>
  );
}

export function PacePanel({ tasks }: { tasks: Task[] }) {
  const headingId = useId();
  const series = closedPerDay(tasks, today());
  const week = weekOverWeek(series);
  const label = translate('home.paceChart');

  return (
    <section className="panel home-pace" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.paceTitle')}</h2>
      </div>
      <div className="pace-head">
        <span className="pace-value numeral">{week.current}</span>
        <span className="pace-copy">
          <span>{translate('home.thisWeek')}</span>
          <Delta current={week.current} previous={week.previous} />
        </span>
      </div>
      {week.current + week.previous > 0 ? (
        <>
          <ColumnChart columns={toColumns(series)} label={label} />
          <ChartTable caption={translate('home.tableCaption', { name: label })} headers={[translate('home.day'), translate('home.count')]} rows={series.map(entry => [formatDate(entry.date), entry.count])} />
        </>
      ) : (
        <p className="home-note">{translate('home.paceEmptyText')}</p>
      )}
      <h3 className="home-sub">{translate('home.cycleTitle')}</h3>
      <CycleTime tasks={tasks} />
    </section>
  );
}
