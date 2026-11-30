import { useState } from 'react';
import type { Member } from '@daybook/domain';
import { EmptyState } from '../../core/components/EmptyState';
import { Icon } from '../../core/components/Icon';
import { Modal } from '../../core/components/Modal';
import { useTasks } from '../../tasks/services/queries';
import { useTeams } from '../../teams/services/queries';
import { useBootstrap } from '../../workspace/services/queries';
import { useCanManageOrganization, useMembers } from '../services/queries';
import { InviteForm } from './InviteForm';
import { MembersTable } from './MembersTable';
import { translate } from '@/modules/core/i18n/i18n';
import { MembersToolbar } from './MembersToolbar';

function filterMembers(members: Member[], role: string, query: string): Member[] {
  const term = query.trim().toLowerCase();
  return members.filter(member => {
    if (role !== 'all' && member.role !== role) return false;
    return !term || member.name.toLowerCase().includes(term) || member.email.toLowerCase().includes(term);
  });
}

export function MembersSection() {
  const { data: members = [] } = useMembers();
  const { data: tasks = [] } = useTasks();
  const { data: teams = [] } = useTeams();
  const { data: bootstrap } = useBootstrap();
  const canManage = useCanManageOrganization();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [inviteOpen, setInviteOpen] = useState(false);
  const visible = filterMembers(members, role, query);

  return (
    <>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <MembersToolbar query={query} role={role} onQuery={setQuery} onRole={setRole} />
        <span className="sp" />
        {canManage && (
          <button className="btn btn-primary btn-sm" type="button" onClick={() => setInviteOpen(true)}>
            <Icon name="user-plus" size={14} />
            {translate('members.invite')}
          </button>
        )}
      </div>
      {visible.length ? (
        <MembersTable members={visible} tasks={tasks} teams={teams} meId={bootstrap?.me.id ?? ''} />
      ) : (
        <EmptyState icon="search-x" title={translate('members.emptyTitle')} text={translate('members.emptyText')} className="sm" />
      )}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title={translate('members.invite')}>
        <InviteForm />
      </Modal>
    </>
  );
}
