export interface ReleaseAsset {
  name: string;
  size: number;
  browser_download_url: string;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
  downloadUrl: string;
  installerName: string | null;
  installerSizeBytes: number | null;
  releaseNotes: string;
  publishedAt: string | null;
}

const RELEASES_API = 'https://api.github.com/repos/arnav-1124/channel-desk/releases/latest';
const RELEASES_PAGE = 'https://github.com/arnav-1124/channel-desk/releases/latest';

export function getAppVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.1.0';
}

function parseSemver(version: string): [number, number, number] {
  const clean = version.trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((p) => Number.parseInt(p, 10));
  return [
    Number.isFinite(parts[0]) ? parts[0] : 0,
    Number.isFinite(parts[1]) ? parts[1] : 0,
    Number.isFinite(parts[2]) ? parts[2] : 0,
  ];
}

/** Returns -1 if current < latest, 0 if equal, 1 if current > latest. */
export function compareSemver(current: string, latest: string): -1 | 0 | 1 {
  const a = parseSemver(current);
  const b = parseSemver(latest);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}

export function pickWindowsInstaller(assets: ReleaseAsset[]): ReleaseAsset | null {
  const exe = assets.find((a) => a.name.toLowerCase().endsWith('-setup.exe'));
  if (exe) return exe;
  const anyExe = assets.find((a) => a.name.toLowerCase().endsWith('.exe'));
  if (anyExe) return anyExe;
  const msi = assets.find((a) => a.name.toLowerCase().endsWith('.msi'));
  return msi ?? null;
}

export async function checkLatestRelease(currentVersion = getAppVersion()): Promise<UpdateCheckResult> {
  const resp = await fetch(RELEASES_API, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!resp.ok) {
    throw new Error(`Could not check for updates (HTTP ${resp.status}). Try again later.`);
  }
  const data = (await resp.json()) as {
    tag_name?: string;
    html_url?: string;
    body?: string;
    published_at?: string;
    assets?: ReleaseAsset[];
  };
  const latestVersion = (data.tag_name ?? currentVersion).replace(/^v/i, '');
  const installer = pickWindowsInstaller(Array.isArray(data.assets) ? data.assets : []);
  const releaseUrl = data.html_url || RELEASES_PAGE;
  return {
    hasUpdate: compareSemver(currentVersion, latestVersion) < 0,
    currentVersion: currentVersion.replace(/^v/i, ''),
    latestVersion,
    releaseUrl,
    downloadUrl: installer?.browser_download_url || releaseUrl,
    installerName: installer?.name ?? null,
    installerSizeBytes: installer?.size ?? null,
    releaseNotes: (data.body ?? '').trim(),
    publishedAt: data.published_at ? data.published_at.slice(0, 10) : null,
  };
}
