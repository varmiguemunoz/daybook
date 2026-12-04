import { Icon } from '@/modules/core/components/Icon';
import { Skeleton } from '@/modules/core/components/Skeleton';
import { RichText } from '@/modules/core/i18n/components/RichText';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { formatDate } from '@/modules/core/utils/dates';
import { useDesktopReleases } from '../hooks/use-desktop-releases';
import { DESKTOP_PLATFORMS, RELEASES_PAGE, type DesktopPlatform, type DesktopRelease } from '../lib/desktop-releases';

const PLATFORM_LABELS: Record<DesktopPlatform, MessageKey> = {
  linux: 'settings.desktopLinux',
  macSilicon: 'settings.desktopMacSilicon',
  macIntel: 'settings.desktopMacIntel',
  windows: 'settings.desktopWindows',
};

function DownloadButton({ release, platform }: { release: DesktopRelease; platform: DesktopPlatform }) {
  const url = release.downloads[platform];
  if (!url) return <span className="faint">{translate('settings.desktopUnavailable')}</span>;
  const label = translate('settings.desktopDownloadFor', { version: release.version, platform: translate(PLATFORM_LABELS[platform]) });

  return (
    <a className="btn btn-secondary btn-sm" href={url} target="_blank" rel="noopener noreferrer" aria-label={label}>
      <Icon name="download" size={13} />
      {translate('settings.desktopDownload')}
    </a>
  );
}

function ReleaseRow({ release, latest }: { release: DesktopRelease; latest: boolean }) {
  return (
    <tr>
      <td>
        <strong>v{release.version}</strong>
        {latest && <span className="dl-latest">{translate('settings.desktopLatest')}</span>}
      </td>
      <td className="faint">{formatDate(release.publishedAt.slice(0, 10), true)}</td>
      {DESKTOP_PLATFORMS.map(platform => (
        <td key={platform}>
          <DownloadButton release={release} platform={platform} />
        </td>
      ))}
    </tr>
  );
}

function ReleasesTable({ releases }: { releases: DesktopRelease[] }) {
  return (
    <div className="panel dl-panel">
      <table className="dl-t">
        <thead>
          <tr>
            <th>{translate('settings.desktopVersion')}</th>
            <th>{translate('settings.desktopDate')}</th>
            {DESKTOP_PLATFORMS.map(platform => (
              <th key={platform}>{translate(PLATFORM_LABELS[platform])}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {releases.map((release, index) => (
            <ReleaseRow key={release.version} release={release} latest={index === 0} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReleasesBody() {
  const { data, isPending, isError } = useDesktopReleases();
  if (isPending) return <Skeleton lines={5} />;
  if (isError) return <p className="ai-note">{translate('settings.desktopFailed')}</p>;
  if (data.length === 0) return <p className="ai-note">{translate('settings.desktopEmpty')}</p>;
  return <ReleasesTable releases={data} />;
}

export function DesktopSection() {
  return (
    <>
      <h1>{translate('settings.desktopTitle')}</h1>
      <p className="lead">{translate('settings.desktopLead')}</p>
      <ReleasesBody />
      <p className="ai-note">
        <RichText text={translate('settings.desktopNote')} />
      </p>
      <p className="ai-note">
        <a href={RELEASES_PAGE} target="_blank" rel="noopener noreferrer">
          {translate('settings.desktopAllFiles')}
        </a>
      </p>
    </>
  );
}
