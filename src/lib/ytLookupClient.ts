import { invoke } from '@tauri-apps/api/core';
import { isTauriRuntime } from './storageAdapter';
import { extensionLookup, getExtensionStatus, type LookupMode } from './ytExtensionBridge';
import {
  checkLookupRateLimit,
  isRateLimitedMode,
  normalizeLookupTarget,
  readCachedLookupEntry,
  recordLiveLookup,
  writeCachedLookup,
  writeLookupAlias,
  type CachedLookupEntry,
} from './ytLookupSafety';

export interface PublicVideoData {
  id: string;
  title: string;
  channelName: string;
  channelId: string;
  viewCount: number;
  durationSeconds: number;
  publishDate: string;
  category: string;
  isFamilySafe: boolean | null;
  isLive: boolean;
  keywords: string[];
  description: string;
  hashtags: string[];
  monetizationSignal: {
    detected: boolean;
    confidence: string;
    evidence: string[];
  };
  thumbnails: Array<{ label: string; url: string }>;
  rssUrl: string | null;
}

export interface PublicChannelData {
  channelId: string;
  name: string;
  vanityUrl: string;
  description: string;
  keywords: string[];
  avatarUrl: string;
  subscriberText: string | null;
  videoCountText: string | null;
  rssUrl: string;
}

export interface MonetizationCheckReport {
  targetType: 'video' | 'channel';
  name: string;
  channelName: string;
  channelId: string;
  subscriberText: string | null;
  verdict: string;
  strongSignals: string[];
  weakSignals: string[];
  videosChecked: Array<{
    id: string;
    title: string;
    kind?: 'video' | 'short';
    hasSuperThanks: boolean;
    hasAdSlots: boolean;
  }>;
  honestWarning: string;
}

export interface DislikeEstimate {
  id: string;
  likes: number;
  dislikes: number;
  rating: number;
  viewCount: number;
}

export interface LookupResultMeta {
  fromCache: boolean;
  cachedAt: number | null;
  partial: boolean;
}

export interface LookupOptions {
  forceRefresh?: boolean;
}

const lastLookupMeta = new Map<string, LookupResultMeta>();

export function getLastLookupMeta(mode: LookupMode, target: string): LookupResultMeta | null {
  return lastLookupMeta.get(`${mode}:${normalizeLookupTarget(mode, target)}`) ?? null;
}

function setMeta(mode: LookupMode, target: string, meta: LookupResultMeta): void {
  lastLookupMeta.set(`${mode}:${normalizeLookupTarget(mode, target)}`, meta);
}

/**
 * Cross-seeds reusable data across tools in persistent 1-hour localStorage
 * without ever downgrading an existing full record with a partial one.
 */
export function persistCrossToolData(mode: LookupMode, target: string, data: unknown, now = Date.now()): void {
  writeCachedLookup(mode, target, data, now, { source: mode, partial: false, force: true });

  if (mode === 'channel') {
    const ch = data as PublicChannelData;
    const inputNorm = normalizeLookupTarget('channel', target);
    if (ch?.channelId) {
      const idNorm = normalizeLookupTarget('channel', ch.channelId);
      writeCachedLookup('channel', ch.channelId, ch, now, { source: 'channel', partial: false, force: true });
      writeLookupAlias(inputNorm, idNorm, now);
    }
    if (ch?.vanityUrl) {
      const vanityNorm = normalizeLookupTarget('channel', ch.vanityUrl);
      writeCachedLookup('channel', ch.vanityUrl, ch, now, { source: 'channel', partial: false, force: true });
      writeLookupAlias(inputNorm, vanityNorm, now);
      if (ch.channelId) writeLookupAlias(vanityNorm, normalizeLookupTarget('channel', ch.channelId), now);
    }
    return;
  }

  if (mode === 'monetize') {
    const rep = data as MonetizationCheckReport;
    const inputNorm = normalizeLookupTarget('monetize', target);
    if (rep?.targetType === 'channel' && rep.channelId) {
      const idNorm = normalizeLookupTarget('monetize', rep.channelId);
      writeCachedLookup('monetize', rep.channelId, rep, now, { source: 'monetize', partial: false, force: true });
      writeLookupAlias(inputNorm, idNorm, now);

      // Seed Channel ID & Feed Finder cache if no full channel record is stored yet.
      const handleGuess = target.trim().startsWith('@')
        ? `https://www.youtube.com/${target.trim()}`
        : `https://www.youtube.com/channel/${rep.channelId}`;
      const seededChannel: PublicChannelData = {
        channelId: rep.channelId,
        name: rep.name || rep.channelName,
        vanityUrl: handleGuess,
        description: '',
        keywords: [],
        avatarUrl: '',
        subscriberText: rep.subscriberText,
        videoCountText: null,
        rssUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${rep.channelId}`,
      };
      writeCachedLookup('channel', rep.channelId, seededChannel, now, { source: 'monetize', partial: true });
      writeCachedLookup('channel', target, seededChannel, now, { source: 'monetize', partial: true });
    }
    return;
  }

  if (mode === 'video') {
    const vid = data as PublicVideoData;
    if (vid?.id) {
      writeCachedLookup('video', vid.id, vid, now, { source: 'video', partial: false, force: true });

      // Seed partial monetization signal for the same video so checking monetization costs 0 extra requests.
      const sig = vid.monetizationSignal;
      if (sig) {
        const seededReport: MonetizationCheckReport = {
          targetType: 'video',
          name: vid.title,
          channelName: vid.channelName,
          channelId: vid.channelId,
          subscriberText: null,
          verdict: sig.detected ? 'Likely Monetized (Ad Signals)' : 'Unclear (No Public Ad Markers)',
          strongSignals: sig.confidence === 'high' ? sig.evidence : [],
          weakSignals: sig.confidence !== 'high' ? sig.evidence : [],
          videosChecked: [
            {
              id: vid.id,
              title: vid.title,
              kind: 'video',
              hasSuperThanks: sig.evidence.some((e) => /super thanks|join|membership/i.test(e)),
              hasAdSlots: sig.detected,
            },
          ],
          honestWarning:
            'Reused from your 1-hour video lookup cache. Since 2021 YouTube can run ads on non-monetized videos too, so only YouTube Studio confirms Partner status.',
        };
        writeCachedLookup('monetize', vid.id, seededReport, now, { source: 'video', partial: true });
      }
    }
  }
}

function readCached<T>(mode: LookupMode, target: string, opts?: LookupOptions): CachedLookupEntry<T> | null {
  if (opts?.forceRefresh) return null;
  return readCachedLookupEntry<T>(mode, target, Date.now(), { allowPartial: true });
}

async function webLookup<T>(mode: LookupMode, target: string, opts?: LookupOptions): Promise<T> {
  const cached = readCached<T>(mode, target, opts);
  if (cached !== null) {
    setMeta(mode, target, { fromCache: true, cachedAt: cached.at, partial: Boolean(cached.partial) });
    return cached.data;
  }

  if (isRateLimitedMode(mode)) {
    const limit = checkLookupRateLimit();
    if (!limit.allowed) {
      throw new Error(
        `Safety limit reached: max 3 live YouTube lookups per hour to protect your IP. Wait about ${limit.waitMinutes} min (cached results remain instant).`,
      );
    }
    recordLiveLookup();
  }

  // When the Browser Helper extension is connected, run only through it and report its real error if any.
  if (getExtensionStatus().connected) {
    const data = await extensionLookup<T>(mode, target);
    persistCrossToolData(mode, target, data);
    setMeta(mode, target, { fromCache: false, cachedAt: Date.now(), partial: false });
    return data;
  }

  const resp = await fetch(`/api/yt-lookup?mode=${encodeURIComponent(mode)}&target=${encodeURIComponent(target)}`);
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Live lookup requires the deployed site (Vercel), the Browser Helper extension, or the Desktop App.',
    );
  }
  persistCrossToolData(mode, target, data as T);
  setMeta(mode, target, { fromCache: false, cachedAt: Date.now(), partial: false });
  return data as T;
}

async function desktopLookup<T>(mode: LookupMode, target: string, cmd: string, args: Record<string, unknown>, opts?: LookupOptions): Promise<T> {
  const cached = readCached<T>(mode, target, opts);
  if (cached !== null) {
    setMeta(mode, target, { fromCache: true, cachedAt: cached.at, partial: Boolean(cached.partial) });
    return cached.data;
  }
  const data = await invoke<T>(cmd, args);
  persistCrossToolData(mode, target, data);
  setMeta(mode, target, { fromCache: false, cachedAt: Date.now(), partial: false });
  return data;
}

export function formatLookupError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return 'Lookup failed. Check your connection and try again.';
}

export async function lookupPublicVideo(urlOrId: string, opts?: LookupOptions): Promise<PublicVideoData> {
  if (isTauriRuntime()) {
    return desktopLookup<PublicVideoData>('video', urlOrId, 'lookup_public_video', { videoUrl: urlOrId }, opts);
  }
  return webLookup<PublicVideoData>('video', urlOrId, opts);
}

export async function lookupPublicChannel(handleOrUrl: string, opts?: LookupOptions): Promise<PublicChannelData> {
  if (isTauriRuntime()) {
    return desktopLookup<PublicChannelData>('channel', handleOrUrl, 'lookup_public_channel', { channelInput: handleOrUrl }, opts);
  }
  return webLookup<PublicChannelData>('channel', handleOrUrl, opts);
}

export async function lookupMonetizationSignal(videoOrChannel: string, opts?: LookupOptions): Promise<MonetizationCheckReport> {
  if (isTauriRuntime()) {
    return desktopLookup<MonetizationCheckReport>('monetize', videoOrChannel, 'lookup_monetization_signal', { target: videoOrChannel }, opts);
  }
  return webLookup<MonetizationCheckReport>('monetize', videoOrChannel, opts);
}

export async function lookupSearchIdeas(query: string, opts?: LookupOptions): Promise<string[]> {
  if (isTauriRuntime()) {
    return desktopLookup<string[]>('suggest', query, 'fetch_search_suggestions', { query }, opts);
  }
  const data = await webLookup<{ suggestions: string[] }>('suggest', query, opts);
  return data.suggestions ?? [];
}

export async function lookupDislikeEstimate(urlOrId: string, opts?: LookupOptions): Promise<DislikeEstimate> {
  if (isTauriRuntime()) {
    return desktopLookup<DislikeEstimate>('dislike', urlOrId, 'fetch_dislike_estimate', { videoUrl: urlOrId }, opts);
  }
  return webLookup<DislikeEstimate>('dislike', urlOrId, opts);
}
