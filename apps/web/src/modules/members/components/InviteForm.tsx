import { useState } from 'react';
import type { Role } from '@daybook/domain';
import { useInviteMember } from '../services/queries';
import { translate } from '@/modules/core/i18n/i18n';
import { roleName } from '@/modules/core/i18n/vocab-names';
import { showToast } from '../../core/components/Toast';

export function InviteForm() {
  const create = useInviteMember();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    try {
      await create.mutateAsync({ email: email.trim(), role });
      setEmail('');
      showToast(translate('members.sent'), 'success');
    } catch {
      showToast(translate('members.sendFailed'), 'error');
    }
  }

  return (
    <form className="col" style={{ gap: 10 }} onSubmit={submit}>
      <input className="input" value={email} onChange={event => setEmail(event.target.value)} type="email" autoComplete="email" placeholder={translate('members.email')} aria-label={translate('members.emailLabel')} />
      <select className="select" value={role} onChange={event => setRole(event.target.value as typeof role)} aria-label={translate('members.columnRole')}>
        <option value="member">{roleName('member')}</option>
        <option value="admin">{roleName('admin')}</option>
      </select>
      <button className="btn btn-primary" type="submit" disabled={create.isPending}>
        {create.isPending ? translate('members.sending') : translate('members.send')}
      </button>
    </form>
  );
}
