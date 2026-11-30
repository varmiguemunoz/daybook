import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useUiStore } from '../../modules/core/states/ui-store';
import { CommandPalette } from '../../modules/search/components/CommandPalette';
import { useBootstrap } from '../../modules/workspace/services/queries';
import { useNotifications } from '../../modules/notifications/services/queries';
import { useSSE } from '../../modules/core/hooks/use-sse';
import { useCurrentDay } from '../../modules/core/hooks/use-current-day';
import { useSessionRecovery } from '../../modules/auth/hooks/use-session-recovery';
import { useApplyTheme } from '../../modules/settings/hooks/use-theme';
import { useI18n, useT } from '@/modules/core/i18n/i18n';
import { Pet } from '@/modules/pet/components/Pet';
import { usePetTaskEvents } from '@/modules/pet/hooks/use-pet-task-events';
import { ErrorBoundary } from '../../modules/core/components/ErrorBoundary';
import { ViewSkeleton } from '@/modules/core/components/ViewState';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { BottomNav } from './BottomNav';
import { useLanguageSync, useProfileTimeZone } from '@/modules/settings/hooks/use-profile-preferences';
import { TaskOverlays } from './TaskOverlays';

function SkipLink() {
  const t = useT();

  return (
    <a
      className="skip"
      href="#main-content"
      onClick={event => {
        event.preventDefault();
        document.getElementById('main-content')?.focus();
      }}
    >
      {t('shell.skipToContent')}
    </a>
  );
}

export function Shell() {
  const { data } = useBootstrap();
  useSSE(data?.workspace.id, useSessionRecovery());
  const day = useCurrentDay();
  const locale = useI18n(state => state.locale);
  const timeZone = useI18n(state => state.timeZone);
  useProfileTimeZone(data?.me);
  useLanguageSync();
  const { data: unread = [] } = useNotifications(true);
  useApplyTheme();
  usePetTaskEvents();
  const { pathname } = useLocation();
  const sidebarOpen = useUiStore(state => state.sidebarOpen);
  const toggleSidebar = useUiStore(state => state.toggleSidebar);
  const collapsed = !sidebarOpen;

  return (
    <>
      <SkipLink />
      <div className={`shell ${collapsed ? 'collapsed' : ''}`.trim()}>
        <Sidebar me={data?.me} collapsed={collapsed} onToggle={toggleSidebar} />
        <main className="main sky sky-quiet" id="main">
          <Topbar me={data?.me} unread={unread.length} />
          <div className="content" id="main-content" tabIndex={-1} data-keep={`c:${pathname}`} key={`${day}:${locale}:${timeZone}`}>
            <ErrorBoundary key={pathname} name="page">
              <Suspense fallback={<ViewSkeleton variant="page" />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
        <BottomNav />
      </div>
      <ErrorBoundary name="palette" fallback={() => null}>
        <CommandPalette />
      </ErrorBoundary>
      <TaskOverlays />
      <Pet />
    </>
  );
}
