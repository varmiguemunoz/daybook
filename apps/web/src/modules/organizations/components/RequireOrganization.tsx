import { useEffect } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { Outlet } from 'react-router-dom';
import { Providers } from '../../../app/providers';
import { Modal } from '../../core/components/Modal';
import { CreateOrganizationForm } from './CreateOrganizationForm';
import { translate } from '@/modules/core/i18n/i18n';

function CreateOrganizationModal() {
  return (
    <div className="auth">
      <Modal open title={translate('org.createTitle')} centered>
        <p className="muted">{translate('org.createLead')}</p>
        <CreateOrganizationForm />
      </Modal>
    </div>
  );
}

export function RequireOrganization() {
  const { orgId } = useAuth({ treatPendingAsSignedOut: false });
  const { isLoaded, user } = useUser();
  const { setActive } = useClerk();
  const firstOrganizationId = user?.organizationMemberships[0]?.organization.id;

  useEffect(() => {
    if (!orgId && firstOrganizationId) void setActive({ organization: firstOrganizationId });
  }, [orgId, firstOrganizationId, setActive]);

  if (orgId) {
    return (
      <Providers key={orgId}>
        <Outlet />
      </Providers>
    );
  }
  if (!isLoaded || firstOrganizationId) return <div className="auth" aria-busy="true" />;
  return <CreateOrganizationModal />;
}
