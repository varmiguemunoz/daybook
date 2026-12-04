import type { ReactNode } from 'react';
import { Skeleton } from '../../core/components/Skeleton';
import { useBootstrap } from '../../workspace/services/queries';
import { MembersSection } from '../../members/components/MembersSection';
import { PermissionsTable } from '../../members/components/PermissionsTable';
import { TeamsManager } from '../../teams/components/TeamsManager';
import { LabelsManager } from '../../labels/components/LabelsManager';
import { AppearanceSection } from './AppearanceSection';
import { WorkspaceSection } from './WorkspaceSection';
import { ProfileSection } from './ProfileSection';
import { ShortcutsSection } from './ShortcutsSection';
import { AssistantsSection } from './AssistantsSection';
import { DesktopSection } from './DesktopSection';
import { translate } from '@/modules/core/i18n/i18n';

function Section({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      {children}
    </>
  );
}

function ProfileLoader() {
  const { data } = useBootstrap();
  return data ? <ProfileSection key={data.me.id} me={data.me} /> : <Skeleton lines={6} />;
}

export function SettingsBody({ section }: { section: string }) {
  const sections: Record<string, ReactNode> = {
    appearance: <AppearanceSection />,
    desktop: <DesktopSection />,
    members: (
      <Section title={translate('settingsNav.members')} lead={translate('settings.membersLead')}>
        <MembersSection />
      </Section>
    ),
    teams: (
      <Section title={translate('settingsNav.teams')} lead={translate('settings.teamsLead')}>
        <TeamsManager />
      </Section>
    ),
    labels: (
      <Section title={translate('settingsNav.labels')} lead={translate('settings.labelsLead')}>
        <LabelsManager />
      </Section>
    ),
    permissions: (
      <Section title={translate('settingsNav.permissions')} lead={translate('settings.permissionsLead')}>
        <PermissionsTable />
      </Section>
    ),
    profile: <ProfileLoader />,
    shortcuts: <ShortcutsSection />,
    assistants: <AssistantsSection />,
  };

  return sections[section] ?? <WorkspaceSection />;
}
