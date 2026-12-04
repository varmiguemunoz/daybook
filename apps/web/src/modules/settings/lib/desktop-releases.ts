const REPO = 'varmiguemunoz/sprintos';
const TAG_PREFIX = 'desktop-v';
const MAX_RELEASES = 5;

export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases?per_page=30`;

export const DESKTOP_PLATFORMS = ['linux', 'macSilicon', 'macIntel', 'windows'] as const;
export type DesktopPlatform = (typeof DESKTOP_PLATFORMS)[number];

const ASSET_SUFFIXES: Record<DesktopPlatform, string> = {
  linux: '.AppImage',
  macSilicon: '.dmg',
  macIntel: '.dmg',
  windows: '-setup.exe',
};

interface GithubAsset {
  name: string;
  browser_download_url: string;
}

interface GithubRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  assets: GithubAsset[];
}

export interface DesktopRelease {
  version: string;
  publishedAt: string;
  downloads: Record<DesktopPlatform, string | null>;
}

function findDownload(assets: GithubAsset[], platform: DesktopPlatform): string | null {
  const asset = assets.find(item => item.name.endsWith(ASSET_SUFFIXES[platform]));
  return asset?.browser_download_url ?? null;
}

function isPublishedDesktop(release: GithubRelease): boolean {
  return !release.draft && !release.prerelease && release.tag_name.startsWith(TAG_PREFIX);
}

function toDesktopRelease(release: GithubRelease): DesktopRelease {
  const entries = DESKTOP_PLATFORMS.map(platform => [platform, findDownload(release.assets, platform)]);
  return {
    version: release.tag_name.slice(TAG_PREFIX.length),
    publishedAt: release.published_at ?? '',
    downloads: Object.fromEntries(entries) as DesktopRelease['downloads'],
  };
}

export async function fetchDesktopReleases(): Promise<DesktopRelease[]> {
  const response = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`GitHub releases ${response.status}`);
  const releases = (await response.json()) as GithubRelease[];
  return releases.filter(isPublishedDesktop).slice(0, MAX_RELEASES).map(toDesktopRelease);
}
