import { useState } from 'react';
import { useOrganization } from '@clerk/react';
import { WorkspaceLogo } from '../../core/components/Brand';
import { showToast } from '../../core/components/Toast';
import { useCanManageOrganization } from '../../members/services/queries';
import { translate } from '@/modules/core/i18n/i18n';
import { DeleteWorkspace } from './DeleteWorkspace';

const LOGO_COLOR = '#1D1C1A';

function WorkspaceIdentity({ name }: { name: string }) {
  return (
    <div className="row" style={{ gap: 14, marginBottom: 18 }}>
      <WorkspaceLogo name={name || 'W'} color={LOGO_COLOR} size={52} />
      <div>
        <div className="label" style={{ marginBottom: 6 }}>
          {translate('settings.workspaceIcon')}
        </div>
        <div className="faint" style={{ fontSize: 12.5 }}>
          {translate('settings.workspaceIconHint')}
        </div>
      </div>
    </div>
  );
}

function WorkspaceRows({ name, slug, editable, onName }: { name: string; slug: string; editable: boolean; onName: (v: string) => void }) {
  return (
    <>
      <div className="srow">
        <div>
          <div className="t">{translate('settings.workspaceName')}</div>
          <div className="d">{translate('settings.workspaceNameHint')}</div>
        </div>
        <div className="row">
          <input
            className="input"
            value={name}
            onChange={event => onName(event.target.value)}
            disabled={!editable}
            aria-label={translate('settings.workspaceName')}
          />
        </div>
      </div>
      <div className="srow">
        <div>
          <div className="t">{translate('settings.workspaceUrl')}</div>
          <div className="d">{translate('settings.workspaceUrlHint')}</div>
        </div>
        <div className="row">
          <span className="faint num">{slug}</span>
        </div>
      </div>
    </>
  );
}

function useRenameWorkspace() {
  const { organization } = useOrganization();
  const [pending, setPending] = useState(false);

  async function rename(name: string) {
    if (!organization) return;
    setPending(true);
    try {
      await organization.update({ name });
      showToast(translate('settings.workspaceUpdated'), 'success');
    } catch {
      showToast(translate('settings.workspaceFailed'), 'error');
    } finally {
      setPending(false);
    }
  }

  return { rename, pending };
}

export function WorkspaceSection() {
  const { organization } = useOrganization();
  const editable = useCanManageOrganization();
  const [name, setName] = useState(organization?.name ?? '');
  const { rename, pending } = useRenameWorkspace();

  return (
    <>
      <h1>{translate('settings.workspaceTitle')}</h1>
      <p className="lead">{translate('settings.workspaceLead')}</p>
      <div className="sblock" style={{ marginTop: 0 }}>
        <WorkspaceIdentity name={name} />
        <WorkspaceRows name={name} slug={organization?.slug ?? ''} editable={editable} onName={setName} />
        {editable && (
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
            <button className="btn btn-primary" type="button" onClick={() => rename(name.trim())} disabled={pending || !name.trim()}>
              {pending ? translate('settings.saving') : translate('settings.save')}
            </button>
          </div>
        )}
      </div>
      {editable && <DeleteWorkspace />}
    </>
  );
}
