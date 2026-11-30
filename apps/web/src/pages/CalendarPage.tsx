import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState, ViewSkeleton } from '@/modules/core/components/ViewState';
import { translate } from '@/modules/core/i18n/i18n';
import { PageHeader } from '../modules/core/components/PageHeader';
import { SearchField } from '../modules/core/components/SearchField';
import { monthName, today, addDays, formatDate, isoDate, parseDate, startOfWeek } from '../modules/core/utils/dates';
import { CalendarToolbar, type CalendarMode } from '../modules/views/components/CalendarToolbar';
import { CalendarGrid } from '../modules/views/components/CalendarGrid';
import { useTaskView } from '../modules/tasks/hooks/use-task-view';
import { NewTaskButton } from '../modules/tasks/components/NewTaskButton';
import { TaskFilters } from '../modules/tasks/components/TaskFilters';

const WEEK_LENGTH = 7;

function monthLabel(date: Date): string {
  return `${monthName(date.getMonth())} ${date.getFullYear()}`;
}

function rangeLabel(start: Date): string {
  const end = addDays(start, WEEK_LENGTH - 1);
  return `${formatDate(isoDate(start))} – ${formatDate(isoDate(end))}, ${end.getFullYear()}`;
}

export function CalendarPage() {
  const view = useTaskView('calendar');
  const [params] = useSearchParams();
  const [mode, setMode] = useState<CalendarMode>(params.get('mode') === 'week' ? 'week' : 'month');
  const [cursor, setCursor] = useState(() => parseDate(params.get('date')) ?? today());

  const shift = (delta: number) =>
    setCursor(current => (mode === 'month' ? new Date(current.getFullYear(), current.getMonth() + delta, 1) : addDays(current, delta * WEEK_LENGTH)));

  return (
    <div className="page flush">
      <PageHeader title={translate('views.calendarTitle')} subtitle={translate('views.calendarSubtitle')} action={<NewTaskButton />} />
      <CalendarToolbar
        mode={mode}
        label={mode === 'month' ? monthLabel(cursor) : rangeLabel(startOfWeek(cursor))}
        onMode={setMode}
        onShift={shift}
        onToday={() => setCursor(today())}
        tools={
          <>
            <SearchField value={view.query} onChange={view.setQuery} />
            <TaskFilters filter={view.filter} members={view.members} onChange={view.setFilter} />
          </>
        }
      />
      {view.isLoading && <ViewSkeleton variant="calendar" />}
      {view.error && <ErrorState />}
      {!view.isLoading && !view.error && <CalendarGrid mode={mode} cursor={cursor} tasks={view.tasks} memberById={view.memberById} />}
    </div>
  );
}
