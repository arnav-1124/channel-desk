export type SafeLookupMode = 'video' | 'channel' | 'monetize' | 'suggest' | 'dislike';

const CACHE_PREFIX = 'channeldesk.ytcache.v1.';
const HISTORY_KEY = 'channeldesk.ytrate.v1';
const HOUR_MS = 60 * 60 * 1000;
export const MAX_LIVE_YT_LOOKUPS_PER_HOUR = 3;

const CACHED_MODES = new Set<SafeLookupMode>(['video', 'channel', 'monetize']);

function normalizeKey(mode: SafeLookupMode, target: string): string {
  return `${CACHE_PREFIX}${mode}:${target.trim().toLowerCase()}`;
}

export function isRateLimitedMode(mode: SafeLookupMode): boolean {
  return CACHED_MODES.has(mode);
}

export function readCachedLookup<T>(mode: SafeLookupMode, target: string, now = Date.now()): T | null {
  if (!isRateLimitedMode(mode) || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(normalizeKey(mode, target));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; data?: T };
    if (typeof parsed.at !== 'number' || now - parsed.at >= HOUR_MS) {
      window.localStorage.removeItem(normalizeKey(mode, target));
      return null;
    }
    return (parsed.data ?? null) as T | null;
  } catch {
    return null;
  }
}

export function writeCachedLookup<T>(mode: SafeLookupMode, target: string, data: T, now = Date.now()): void {
  if (!isRateLimitedMode(mode) || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(normalizeKey(mode, target), JSON.stringify({ at: now, data }));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRecentLookupTimestamps(now = Date.now()): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t): t is number => typeof t === 'number' && now - t < HOUR_MS).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function checkLookupRateLimit(now = Date.now()): { allowed: boolean; remaining: number; waitMinutes: number } {
  const recent = getRecentLookupTimestamps(now);
  if (recent.length < MAX_LIVE_YT_LOOKUPS_PER_HOUR) {
    return { allowed: true, remaining: MAX_LIVE_YT_LOOKUPS_PER_HOUR - recent.length, waitMinutes: 0 };
  }
  const oldest = recent[0];
  const waitMs = Math.max(60_000, HOUR_MS - (now - oldest));
  return { allowed: false, remaining: 0, waitMinutes: Math.ceil(waitMs / 60_000) };
}

export function recordLiveLookup(now = Date.now()): void {
  if (typeof window === 'undefined') return;
  const recent = getRecentLookupTimestamps(now);
  recent.push(now);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(recent.slice(-MAX_LIVE_YT_LOOKUPS_PER_HOUR)));
  } catch {
    // Ignore storage quota errors
  }
}
