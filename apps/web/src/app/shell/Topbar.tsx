import { useEffect, useState } from 'react';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import type { Member } from '@daybook/domain';
import { Icon } from '../../modules/core/components/Icon';
import { Avatar } from '../../modules/core/components/Avatar';
import { useUiStore } from '../../modules/core/states/ui-store';
import { MOD } from '../../modules/core/utils/platform';
import { useT, type MessageKey } from '@/modules/core/i18n/i18n';
import { PRIMARY_NAV, WORKSPACE_NAV } from './nav-items';

function labelKeyFor(pathname: string): MessageKey {
  const match = [...WORKSPACE_NAV, ...PRIMARY_NAV].find(entry => entry.to === pathname);
  if (match) return match.labelKey;
  if (pathname.startsWith('/settings')) return 'nav.settings';
  if (pathname.startsWith('/teams')) return 'nav.teams';
  return 'nav.home';
}

const ACTIVITY_DELAY_MS = 300;

function ActivityBar() {
  const busy = useIsFetching() + useIsMutating() > 0;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!busy) return setShown(false);
    const timer = setTimeout(() => setShown(true), ACTIVITY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [busy]);

  return <span className={`topbar-progress ${shown ? 'on' : ''}`.trim()} aria-hidden="true" />;
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const t = useT();
  const label = t(labelKeyFor(pathname));

  useEffect(() => {
    document.title = `${label} · Sprintos`;
  }, [label]);

  return (
    <nav className="crumbs trunc" aria-label={t('nav.breadcrumb')}>
      {pathname === '/' ? (
        <button className="cur">{label}</button>
      ) : (
        <>
          <Link className="crumb-link" to="/" viewTransition>
            {t('nav.home')}
          </Link>
          <span className="sep">/</span>
          <button className="cur">{label}</button>
        </>
      )}
    </nav>
  );
}

const OFFLINE_GRACE_MS = 3_000;

function ConnectionNotice() {
  const t = useT();
  const live = useUiStore(state => state.live);
  const [late, setLate] = useState(false);

  useEffect(() => {
    if (live) return;
    const timer = window.setTimeout(() => setLate(true), OFFLINE_GRACE_MS);
    return () => {
      window.clearTimeout(timer);
      setLate(false);
    };
  }, [live]);

  if (live || !late) return null;
  return (
    <span className="conn-notice" role="status">
      {t('shell.reconnecting')}
    </span>
  );
}

export function Topbar({ me, unread }: { me?: Member; unread: number }) {
  const openPalette = useUiStore(state => state.setCommandPaletteOpen);
  const t = useT();

  return (
    <header className="topbar">
      <ActivityBar />
      <Breadcrumbs />
      <span className="sp" />
      <ConnectionNotice />
      <button className="topsearch" type="button" onClick={() => openPalette(true)} aria-label={t('shell.searchLabel')}>
        <Icon name="search" size={14} />
        <span className="lbltxt">{t('shell.searchPlaceholder')}</span>
        <span className="kbd">{MOD}K</span>
      </button>
      <Link to="/notifications" className="ibtn" data-tip={t('nav.notifications')} aria-label={unread ? t('shell.notificationsUnread', { count: unread }) : t('nav.notifications')}>
        <Icon name="bell" size={16} />
        {unread > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 6,
              right: 7,
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: 'var(--accent)',
              boxShadow: '0 0 0 2px var(--bg)',
            }}
          />
        )}
      </Link>
      <button className="ibtn hide-m" type="button" aria-label={t('shell.accountMenu')} style={{ width: 'auto', padding: '0 2px' }}>
        <Avatar member={me} className="md" tip={false} />
      </button>
    </header>
  );
}
