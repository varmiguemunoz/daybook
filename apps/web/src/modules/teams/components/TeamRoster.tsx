import { useState } from 'react';
import type { Member, Team } from '@daybook/domain';
import { Avatar } from '../../core/components/Avatar';
import { Icon } from '../../core/components/Icon';
import { showToast } from '../../core/components/Toast';
import { useAddTeamMember, useRemoveTeamMember } from '../services/queries';
import { translate } from '@/modules/core/i18n/i18n';

function AddMember({ team, available }: { team: Team; available: Member[] }) {
  const [selected, setSelected] = useState('');
  const add = useAddTeamMember();

  function submit() {
    add.mutate({ teamId: team.id, memberId: selected }, { onSuccess: () => setSelected(''), onError: () => showToast(translate('teams.addFailed'), 'error') });
  }

  return (
    <div className="row" style={{ gap: 8 }}>
      <select className="select" value={selected} onChange={event => setSelected(event.target.value)} aria-label={translate('teams.memberToAdd')}>
        <option value="">Add someone to this team…</option>
        {available.map(member => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </select>
      <button className="btn btn-secondary" type="button" onClick={submit} disabled={!selected || add.isPending}>
        {translate('teams.add')}
      </button>
    </div>
  );
}

export function TeamRoster({ team, members }: { team: Team; members: Member[] }) {
  const remove = useRemoveTeamMember();
  const roster = members.filter(member => team.memberIds.includes(member.id));
  const available = members.filter(member => !team.memberIds.includes(member.id));

  return (
    <div className="col" style={{ gap: 8 }}>
      <span className="label">People · {roster.length}</span>
      {roster.map(member => (
        <div key={member.id} className="row" style={{ gap: 10 }}>
          <Avatar member={member} className="sm" tip={false} />
          <span className="trunc grow">{member.name}</span>
          <button
            className="ibtn ibtn-sm"
            type="button"
            aria-label={translate('teams.removeFrom', { name: member.name, team: team.name })}
            onClick={() => remove.mutate({ teamId: team.id, memberId: member.id }, { onError: () => showToast(translate('teams.removeFailed'), 'error') })}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
      {available.length > 0 && <AddMember team={team} available={available} />}
    </div>
  );
}
