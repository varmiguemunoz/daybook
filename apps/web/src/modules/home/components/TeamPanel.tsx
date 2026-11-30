import { useId } from 'react';
import type { Member, Task } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { translate } from '@/modules/core/i18n/i18n';
import { today } from '@/modules/core/utils/dates';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import { UNASSIGNED } from '@/modules/views/lib/view-model';
import { hoursDueThisWeek, memberLoads, unassignedUrgent } from '../lib/insights';
import { StatButton } from './StatButton';

interface Props {
  tasks: Task[];
  members: Member[];
  onInvite?: () => void;
}

const ROWS = 6;

export function TeamPanel({ tasks, members, onInvite }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const day = today();
  const loads = memberLoads(tasks, members, day).slice(0, ROWS);
  const urgent = unassignedUrgent(tasks);

  return (
    <section className="panel home-team" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.teamTitle')}</h2>
      </div>
      {loads.length > 1 ? (
        <table className="team-table">
          <thead>
            <tr>
              <th scope="col">{translate('home.person')}</th>
              <th scope="col">{translate('home.open')}</th>
              <th scope="col">{translate('home.overdueColumn')}</th>
            </tr>
          </thead>
          <tbody>
            {loads.map(({ member, open, overdue }) => (
              <tr key={member.id}>
                <th scope="row">
                  <Avatar member={member} className="sm" tip={false} />
                  <span className="trunc">{member.name}</span>
                </th>
                <td>
                  <button type="button" className="num-link numeral" onClick={() => showTasks({ assignee: [member.id], status: ['backlog', 'todo', 'progress', 'review'] })} aria-label={translate('home.showList', { count: open, name: member.name })}>
                    {open}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className={`num-link numeral ${overdue > 0 ? 'bad' : ''}`.trim()}
                    onClick={() => showTasks({ assignee: [member.id], focus: 'overdue' })}
                    aria-label={translate('home.showList', { count: overdue, name: `${member.name}, ${translate('home.overdue')}` })}
                  >
                    {overdue}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState
          icon="users"
          title={translate('home.teamTitle')}
          text={translate('home.teamEmptyText')}
          className="sm"
          level={3}
          action={
            onInvite && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onInvite}>
                {translate('home.invite')}
              </button>
            )
          }
        />
      )}
      <div className="stat-row compact">
        <StatButton value={urgent.length} label={translate('home.unassignedUrgent')} tone="bad" onClick={() => showTasks({ priority: ['urgent'], assignee: [UNASSIGNED], status: ['backlog', 'todo', 'progress', 'review'] })} />
        <StatButton value={hoursDueThisWeek(tasks, day)} label={translate('home.hoursWeek')} onClick={() => showTasks({ focus: 'due-week' })} />
      </div>
    </section>
  );
}
