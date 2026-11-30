import { useState, type FormEvent } from 'react';
import { useOrganization, useOrganizationList } from '@clerk/react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/modules/core/components/Modal';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import { apiFetch, failureMessage } from '@/modules/core/services/api-client';

function ConfirmDeleteForm({ name, onDeleted, onCancel }: { name: string; onDeleted: () => Promise<void>; onCancel: () => void }) {
  const [typed, setTyped] = useState('');
  const [pending, setPending] = useState(false);
  const matches = typed.trim() === name.trim();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!matches) return;
    setPending(true);
    try {
      await apiFetch<void>('/api/workspace', { method: 'DELETE', body: JSON.stringify({ confirmName: typed }) });
      await onDeleted();
    } catch (error) {
      showToast(failureMessage(error, translate('settings.deleteFailed')), 'error');
      setPending(false);
    }
  }

  return (
    <form className="col" style={{ gap: 14 }} onSubmit={submit}>
      <p style={{ margin: 0 }}>{translate('settings.deleteWarning')}</p>
      <div className="field">
        <label className="label" htmlFor="delete-org-name">
          {translate('settings.deleteTypeName', { name })}
        </label>
        <input id="delete-org-name" className="input" value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" autoFocus />
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn btn-secondary" type="button" onClick={onCancel}>
          {translate('dialog.cancel')}
        </button>
        <button className="btn btn-danger" type="submit" disabled={!matches || pending}>
          {pending ? translate('settings.deleting') : translate('settings.deleteConfirm')}
        </button>
      </div>
    </form>
  );
}

export function DeleteWorkspace() {
  const { organization } = useOrganization();
  const { userMemberships, setActive } = useOrganizationList({ userMemberships: true });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const name = organization?.name ?? '';
  const others = (userMemberships.data ?? []).filter(membership => membership.organization.id !== organization?.id);
  const isLast = userMemberships.isLoading ? true : (userMemberships.count ?? 0) <= 1 && others.length === 0;

  async function moveToAnotherOrganization() {
    const next = others[0]?.organization.id;
    setOpen(false);
    showToast(translate('settings.deleted', { name }), 'success');
    if (next) await setActive?.({ organization: next });
    navigate('/', { replace: true });
  }

  return (
    <div className="sblock danger-zone">
      <h2>{translate('settings.dangerTitle')}</h2>
      <div className="srow">
        <div>
          <div className="t">{translate('settings.deleteTitle')}</div>
          <div className="d">{isLast ? translate('settings.deleteLastHint') : translate('settings.deleteHint')}</div>
        </div>
        <div className="row">
          <button className="btn btn-danger-ghost" type="button" onClick={() => setOpen(true)} disabled={isLast}>
            {translate('settings.deleteAction')}
          </button>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={translate('settings.deleteModalTitle', { name })}>
        {open && <ConfirmDeleteForm name={name} onDeleted={moveToAnotherOrganization} onCancel={() => setOpen(false)} />}
      </Modal>
    </div>
  );
}
