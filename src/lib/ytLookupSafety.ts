export type SafeLookupMode = 'video' | 'channel' | 'monetize' | 'suggest' | 'dislike';

export interface CachedLookupEntry<T> {
  at: number;
  data: T;
  source?: SafeLookupMode;
  partial?: boolean;
}

const CACHE_PREFIX = 'channeldesk.ytcache.v2.';
const ALIAS_PREFIX = 'channeldesk.ytalias.v2.';
const HISTORY_KEY = 'channeldesk.ytrate.v1';
export const CACHE_TTL_MS = 60 * 60 * 1000;
export const MAX_LIVE_YT_LOOKUPS_PER_HOUR = 3;

// Only YouTube page lookups count against the 3/hr safety cap.
// Autocomplete and dislike estimates are still cached for 1 hour to stay instant.
const RATE_LIMITED_MODES = new Set<SafeLookupMode>(['video', 'channel', 'monetize']);

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{20,}$/;

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (VIDEO_ID_RE.test(trimmed)) return trimmed;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] ?? '';
      return VIDEO_ID_RE.test(seg) ? seg : null;
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = url.searchParams.get('v');
      if (v && VIDEO_ID_RE.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live' || parts[0] === 'v') && parts[1]) {
        return VIDEO_ID_RE.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    // Fall through to regex check
  }
  const match = trimmed.match(/[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/);
  return match ? match[1] : null;
}

export function normalizeChannelIdentifier(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (CHANNEL_ID_RE.test(trimmed)) return trimmed.toLowerCase();
  if (trimmed.startsWith('@')) {
    const handle = trimmed.split(/[/?#\s]/)[0];
    return handle.length > 1 ? handle.toLowerCase() : null;
  }
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.replace(/^www\./i, '').toLowerCase();
    if (!host.endsWith('youtube.com')) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length === 0) return null;
    if (parts[0].startsWith('@')) return parts[0].toLowerCase();
    if (parts[0] === 'channel' && parts[1]) return parts[1].toLowerCase();
    if ((parts[0] === 'c' || parts[0] === 'user') && parts[1]) {
      return `${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`;
    }
    return parts[0].toLowerCase();
  } catch {
    return trimmed.toLowerCase().replace(/\s+/g, '');
  }
}

export function normalizeLookupTarget(mode: SafeLookupMode, target: string): string {
  const trimmed = target.trim();
  if (!trimmed) return '';
  if (mode === 'video' || mode === 'dislike') {
    const vid = extractVideoId(trimmed);
    return vid ? `vid:${vid}` : trimmed.toLowerCase();
  }
  if (mode === 'channel') {
    const ch = normalizeChannelIdentifier(trimmed);
    return ch ? `ch:${ch}` : trimmed.toLowerCase();
  }
  if (mode === 'monetize') {
    const vid = extractVideoId(trimmed);
    if (vid) return `vid:${vid}`;
    const ch = normalizeChannelIdentifier(trimmed);
    return ch ? `ch:${ch}` : trimmed.toLowerCase();
  }
  return trimmed.toLowerCase().replace(/\s+/g, ' ');
}

function cacheKey(mode: SafeLookupMode, normalizedTarget: string): string {
  return `${CACHE_PREFIX}${mode}:${normalizedTarget}`;
}

function aliasKey(normalizedTarget: string): string {
  return `${ALIAS_PREFIX}${normalizedTarget}`;
}

export function isRateLimitedMode(mode: SafeLookupMode): boolean {
  return RATE_LIMITED_MODES.has(mode);
}

export function writeLookupAlias(a: string, b: string, now = Date.now()): void {
  if (typeof window === 'undefined') return;
  const na = a.trim().toLowerCase();
  const nb = b.trim().toLowerCase();
  if (!na || !nb || na === nb) return;
  try {
    window.localStorage.setItem(aliasKey(na), JSON.stringify({ at: now, target: nb }));
    window.localStorage.setItem(aliasKey(nb), JSON.stringify({ at: now, target: na }));
  } catch {
    // Ignore storage quota errors
  }
}

function resolveAlias(normalizedTarget: string, now = Date.now()): string | null {
  if (typeof window === 'undefined' || !normalizedTarget) return null;
  try {
    const raw = window.localStorage.getItem(aliasKey(normalizedTarget));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; target?: string };
    if (typeof parsed.at !== 'number' || now - parsed.at >= CACHE_TTL_MS || typeof parsed.target !== 'string') {
      window.localStorage.removeItem(aliasKey(normalizedTarget));
      return null;
    }
    return parsed.target;
  } catch {
    return null;
  }
}

function readRawEntry<T>(mode: SafeLookupMode, normalizedTarget: string, now: number): CachedLookupEntry<T> | null {
  if (!normalizedTarget || typeof window === 'undefined') return null;
  const key = cacheKey(mode, normalizedTarget);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLookupEntry<T>;
    if (typeof parsed.at !== 'number' || now - parsed.at >= CACHE_TTL_MS || parsed.data === undefined) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readCachedLookupEntry<T>(
  mode: SafeLookupMode,
  target: string,
  now = Date.now(),
  opts?: { allowPartial?: boolean },
): CachedLookupEntry<T> | null {
  const allowPartial = opts?.allowPartial ?? true;
  const normalized = normalizeLookupTarget(mode, target);
  if (!normalized) return null;

  const direct = readRawEntry<T>(mode, normalized, now);
  if (direct && (allowPartial || !direct.partial)) return direct;

  if (mode === 'channel' || mode === 'monetize') {
    const aliased = resolveAlias(normalized, now);
    if (aliased) {
      const viaAlias = readRawEntry<T>(mode, aliased, now);
      if (viaAlias && (allowPartial || !viaAlias.partial)) return viaAlias;
    }
  }
  return direct && (allowPartial || !direct.partial) ? direct : null;
}

export function readCachedLookup<T>(mode: SafeLookupMode, target: string, now = Date.now()): T | null {
  return readCachedLookupEntry<T>(mode, target, now)?.data ?? null;
}

export function writeCachedLookup<T>(
  mode: SafeLookupMode,
  target: string,
  data: T,
  now = Date.now(),
  meta?: { source?: SafeLookupMode; partial?: boolean; force?: boolean },
): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeLookupTarget(mode, target);
  if (!normalized) return;

  // Never downgrade an existing full cache record with a partial cross-seeded record.
  if (meta?.partial && !meta?.force) {
    const existing = readRawEntry<T>(mode, normalized, now);
    if (existing && !existing.partial) return;
  }

  const entry: CachedLookupEntry<T> = {
    at: now,
    data,
    source: meta?.source ?? mode,
    partial: meta?.partial ?? false,
  };
  try {
    window.localStorage.setItem(cacheKey(mode, normalized), JSON.stringify(entry));
  } catch {
    pruneExpiredLookupCache(now);
    try {
      window.localStorage.setItem(cacheKey(mode, normalized), JSON.stringify(entry));
    } catch {
      // Ignore persistent storage quota errors
    }
  }
}

export function pruneExpiredLookupCache(now = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || (!k.startsWith(CACHE_PREFIX) && !k.startsWith(ALIAS_PREFIX))) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as { at?: number };
        if (typeof parsed.at !== 'number' || now - parsed.at >= CACHE_TTL_MS) {
          keysToRemove.push(k);
        }
      } catch {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) window.localStorage.removeItem(k);
  } catch {
    // Ignore storage iteration errors
  }
}

export function getRecentLookupTimestamps(now = Date.now()): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is number => typeof t === 'number' && now - t < CACHE_TTL_MS)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function checkLookupRateLimit(now = Date.now()): {
  allowed: boolean;
  remaining: number;
  waitMinutes: number;
} {
  const recent = getRecentLookupTimestamps(now);
  if (recent.length < MAX_LIVE_YT_LOOKUPS_PER_HOUR) {
    return { allowed: true, remaining: MAX_LIVE_YT_LOOKUPS_PER_HOUR - recent.length, waitMinutes: 0 };
  }
  const oldest = recent[0];
  const waitMs = Math.max(60_000, CACHE_TTL_MS - (now - oldest));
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

export function formatCacheAge(at: number, now = Date.now()): string {
  const mins = Math.max(0, Math.floor((now - at) / 60_000));
  if (mins === 0) return 'just now';
  if (mins === 1) return '1 min ago';
  return `${mins} min ago`;
}
