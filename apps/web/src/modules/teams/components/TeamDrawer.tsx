import { useState, type FormEvent } from 'react';
import type { Member, Team } from '@daybook/domain';
import { ConfirmDialog } from '../../core/components/ConfirmDialog';
import { Drawer } from '../../core/components/Drawer';
import { Icon } from '../../core/components/Icon';
import { showToast } from '../../core/components/Toast';
import { useDeleteTeam, useTeams, useUpdateTeam } from '../services/queries';
import { TeamFields, type TeamDraft } from './TeamFields';
import { translate } from '@/modules/core/i18n/i18n';
import { TeamRoster } from './TeamRoster';

function useTeamEditor(team: Team, onClose: () => void) {
  const [draft, setDraft] = useState<TeamDraft>({ name: team.name, description: team.description, icon: team.icon, color: team.color });
  const update = useUpdateTeam();
  const remove = useDeleteTeam();

  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) return;
    update.mutate(
      { id: team.id, patch: { ...draft, name: draft.name.trim() } },
      { onSuccess: () => showToast(translate('teams.updated'), 'success'), onError: () => showToast(translate('teams.updateFailed'), 'error') },
    );
  }

  function destroy() {
    onClose();
    remove
      .mutateAsync(team.id)
      .then(() => showToast(translate('teams.deleted', { name: team.name }), 'success'))
      .catch(() => showToast(translate('teams.deleteFailed'), 'error'));
  }

  return { draft, setDraft, save, destroy, saving: update.isPending };
}

function TeamEditor({ team, members, canManage, onClose }: { team: Team; members: Member[]; canManage: boolean; onClose: () => void }) {
  const { draft, setDraft, save, destroy, saving } = useTeamEditor(team, onClose);
  const [confirming, setConfirming] = useState(false);

  return (
    <fieldset disabled={!canManage} className="col" style={{ gap: 18, border: 0, padding: 0, margin: 0 }}>
      <form className="col" style={{ gap: 14 }} onSubmit={save}>
        <TeamFields draft={draft} onChange={setDraft} />
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-danger-ghost" type="button" onClick={() => setConfirming(true)}>
            <Icon name="trash-2" size={14} />
            {translate('teams.delete')}
          </button>
          <span className="sp" />
          <button className="btn btn-primary" type="submit" disabled={saving || !draft.name.trim()}>
            {saving ? translate('teams.saving') : translate('teams.save')}
          </button>
        </div>
      </form>
      <TeamRoster team={team} members={members} />
      <ConfirmDialog
        open={confirming}
        title={translate('teams.delete')}
        message={translate('teams.deleteMessage', { name: team.name })}
        onConfirm={destroy}
        onClose={() => setConfirming(false)}
      />
    </fieldset>
  );
}

export function TeamDrawer({ teamId, members, canManage, onClose }: { teamId: string | null; members: Member[]; canManage: boolean; onClose: () => void }) {
  const { data: teams } = useTeams();
  const team = teams?.find(item => item.id === teamId);

  if (!team) return null;

  return (
    <Drawer open title={team.name} onClose={onClose}>
      <TeamEditor key={team.id} team={team} members={members} canManage={canManage} onClose={onClose} />
    </Drawer>
  );
}
