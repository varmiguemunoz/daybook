import { useId } from 'react';
import type { Insights, Member, TaskStatus } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { translate } from '@/modules/core/i18n/i18n';
import { useShowTasks } from '@/modules/tasks/hooks/use-show-tasks';
import { UNASSIGNED } from '@/modules/views/lib/view-model';
import { StatButton } from './StatButton';

interface Props {
  team: Insights['team'];
  members: Member[];
  onInvite?: () => void;
}

function withMembers(team: Insights['team'], members: Member[]) {
  const byId = new Map(members.map(member => [member.id, member]));
  return team.members.flatMap(load => {
    const member = byId.get(load.memberId);
    return member ? [{ ...load, member }] : [];
  });
}

const OPEN_STATUSES: TaskStatus[] = ['backlog', 'todo', 'progress', 'review'];

type Load = ReturnType<typeof withMembers>[number];

function LoadRow({ load }: { load: Load }) {
  const showTasks = useShowTasks();
  const { member, open, overdue } = load;
  return (
    <tr>
      <th scope="row">
        <Avatar member={member} className="sm" tip={false} />
        <span className="trunc">{member.name}</span>
      </th>
      <td>
        <button
          type="button"
          className="num-link numeral"
          onClick={() => showTasks({ assignee: [member.id], status: OPEN_STATUSES })}
          aria-label={translate('home.showList', { count: open, name: member.name })}
        >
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
  );
}

function LoadTable({ loads }: { loads: Load[] }) {
  return (
    <table className="team-table">
      <thead>
        <tr>
          <th scope="col">{translate('home.person')}</th>
          <th scope="col">{translate('home.open')}</th>
          <th scope="col">{translate('home.overdueColumn')}</th>
        </tr>
      </thead>
      <tbody>
        {loads.map(load => (
          <LoadRow key={load.member.id} load={load} />
        ))}
      </tbody>
    </table>
  );
}

function NoTeam({ onInvite }: { onInvite?: () => void }) {
  const action = onInvite && (
    <button type="button" className="btn btn-secondary btn-sm" onClick={onInvite}>
      {translate('home.invite')}
    </button>
  );
  return <EmptyState icon="users" title={translate('home.teamTitle')} text={translate('home.teamEmptyText')} className="sm" level={3} action={action} />;
}

export function TeamPanel({ team, members, onInvite }: Props) {
  const headingId = useId();
  const showTasks = useShowTasks();
  const loads = withMembers(team, members);

  return (
    <section className="panel home-team" aria-labelledby={headingId}>
      <div className="panel-h">
        <h2 id={headingId}>{translate('home.teamTitle')}</h2>
      </div>
      {loads.length > 1 ? <LoadTable loads={loads} /> : <NoTeam onInvite={onInvite} />}
      <div className="stat-row compact">
        <StatButton
          value={team.unassignedUrgent}
          label={translate('home.unassignedUrgent')}
          tone="bad"
          onClick={() => showTasks({ priority: ['urgent'], assignee: [UNASSIGNED], status: OPEN_STATUSES })}
        />
        <StatButton value={team.hoursDueThisWeek} label={translate('home.hoursWeek')} onClick={() => showTasks({ focus: 'due-week' })} />
      </div>
    </section>
  );
}
