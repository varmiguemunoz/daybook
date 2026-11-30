import { useState } from 'react';
import type { Member, Task, Team } from '@daybook/domain';
import { ROLES } from '@daybook/domain';
import { translate } from '@/modules/core/i18n/i18n';
import { roleName } from '@/modules/core/i18n/vocab-names';
import { Avatar } from '../../core/components/Avatar';
import { ConfirmDialog } from '../../core/components/ConfirmDialog';
import { Icon } from '../../core/components/Icon';
import { showToast } from '../../core/components/Toast';
import { ApiError } from '../../core/services/api-client';
import { useCanManageOrganization, useChangeRole, useRemoveMember } from '../services/queries';

interface RowProps {
  member: Member;
  teams: Team[];
  openTasks: number;
  isMe: boolean;
  canManage: boolean;
}

function RoleSelect({ member, disabled }: { member: Member; disabled: boolean }) {
  const changeRole = useChangeRole(member);
  return (
    <select
      className="select"
      value={member.role}
      onChange={event => changeRole.mutate(event.target.value as Member['role'], { onError: () => showToast(translate('members.roleFailed'), 'error') })}
      aria-label={translate('members.roleOf', { name: member.name })}
      disabled={disabled || changeRole.isPending}
    >
      {ROLES.map(role => (
        <option key={role} value={role}>
          {roleName(role)}
        </option>
      ))}
    </select>
  );
}

function RemoveMember({ member }: { member: Member }) {
  const remove = useRemoveMember();
  const [confirming, setConfirming] = useState(false);

  function confirm() {
    setConfirming(false);
    remove.mutate(member.id, {
      onSuccess: () => showToast(translate('members.removed', { name: member.name }), 'success'),
      onError: error => showToast(error instanceof ApiError && error.status < 500 ? error.message : translate('members.removeFailed'), 'error'),
    });
  }

  return (
    <>
      <button
        className="ibtn ibtn-sm"
        type="button"
        aria-label={translate('members.remove', { name: member.name })}
        data-tip={translate('members.removeTip')}
        onClick={() => setConfirming(true)}
        disabled={remove.isPending}
      >
        <Icon name="trash-2" size={14} />
      </button>
      <ConfirmDialog
        open={confirming}
        title={translate('members.removeTitle')}
        message={translate('members.removeMessage', { name: member.name })}
        confirmLabel={translate('members.removeConfirm')}
        onConfirm={confirm}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}

function MemberRow({ member, teams, openTasks, isMe, canManage }: RowProps) {
  const memberTeams = teams.filter(team => team.memberIds.includes(member.id));

  return (
    <tr>
      <td>
        <span className="row" style={{ gap: 10 }}>
          <Avatar member={member} className="md" tip={false} />
          <span className="col" style={{ minWidth: 0 }}>
            <b className="trunc" style={{ fontWeight: 500 }}>
              {member.name}
              {isMe && (
                <span className="faint" style={{ fontWeight: 400 }}>
                  {' '}
                  {translate('members.you')}
                </span>
              )}
            </b>
            <span className="faint trunc" style={{ fontSize: 12 }}>
              {member.email}
            </span>
          </span>
        </span>
      </td>
      <td>
        <RoleSelect member={member} disabled={!canManage || isMe} />
      </td>
      <td className="muted">{memberTeams.length ? memberTeams.map(team => team.name).join(', ') : '—'}</td>
      <td className="num">{openTasks}</td>
      <td style={{ textAlign: 'right' }}>{canManage && !isMe && <RemoveMember member={member} />}</td>
    </tr>
  );
}

export function MembersTable({ members, tasks, teams, meId }: { members: Member[]; tasks: Task[]; teams: Team[]; meId: string }) {
  const canManage = useCanManageOrganization();

  return (
    <div className="panel" style={{ overflowX: 'auto' }}>
      <table className="perm-t members-t">
        <thead>
          <tr>
            <th style={{ width: '38%' }}>{translate('members.columnMember')}</th>
            <th style={{ width: 140 }}>{translate('members.columnRole')}</th>
            <th>{translate('members.columnTeams')}</th>
            <th style={{ width: 96 }}>{translate('members.columnOpen')}</th>
            <th style={{ width: 56 }} />
          </tr>
        </thead>
        <tbody>
          {members.map(member => (
            <MemberRow
              key={member.id}
              member={member}
              teams={teams}
              openTasks={tasks.filter(task => task.assigneeId === member.id && task.status !== 'done').length}
              isMe={member.id === meId}
              canManage={canManage}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
