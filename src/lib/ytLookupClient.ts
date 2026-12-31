import { invoke } from '@tauri-apps/api/core';
import { isTauriRuntime } from './storageAdapter';
import { extensionLookup, getExtensionStatus, type LookupMode } from './ytExtensionBridge';
import {
  checkLookupRateLimit,
  isRateLimitedMode,
  readCachedLookup,
  recordLiveLookup,
  writeCachedLookup,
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

async function webLookup<T>(mode: LookupMode, target: string): Promise<T> {
  const cached = readCachedLookup<T>(mode, target);
  if (cached !== null) return cached;

  if (isRateLimitedMode(mode)) {
    const limit = checkLookupRateLimit();
    if (!limit.allowed) {
      throw new Error(
        `Safety limit reached: max 3 live YouTube lookups per hour to protect your IP. Wait about ${limit.waitMinutes} min (cached results remain instant).`,
      );
    }
    recordLiveLookup();
  }

  // When the Browser Helper extension is connected, run ONLY through it and report its real error if any.
  if (getExtensionStatus().connected) {
    const data = await extensionLookup<T>(mode, target);
    writeCachedLookup(mode, target, data);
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
  writeCachedLookup(mode, target, data as T);
  return data as T;
}

export function formatLookupError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return 'Lookup failed. Check your connection and try again.';
}

export async function lookupPublicVideo(urlOrId: string): Promise<PublicVideoData> {
  if (isTauriRuntime()) {
    return invoke<PublicVideoData>('lookup_public_video', { videoUrl: urlOrId });
  }
  return webLookup<PublicVideoData>('video', urlOrId);
}

export async function lookupPublicChannel(handleOrUrl: string): Promise<PublicChannelData> {
  if (isTauriRuntime()) {
    return invoke<PublicChannelData>('lookup_public_channel', { channelInput: handleOrUrl });
  }
  return webLookup<PublicChannelData>('channel', handleOrUrl);
}

export async function lookupMonetizationSignal(videoOrChannel: string): Promise<MonetizationCheckReport> {
  if (isTauriRuntime()) {
    return invoke<MonetizationCheckReport>('lookup_monetization_signal', { target: videoOrChannel });
  }
  return webLookup<MonetizationCheckReport>('monetize', videoOrChannel);
}

export async function lookupSearchIdeas(query: string): Promise<string[]> {
  if (isTauriRuntime()) {
    return invoke<string[]>('fetch_search_suggestions', { query });
  }
  const data = await webLookup<{ suggestions: string[] }>('suggest', query);
  return data.suggestions ?? [];
}

export async function lookupDislikeEstimate(urlOrId: string): Promise<DislikeEstimate> {
  if (isTauriRuntime()) {
    return invoke<DislikeEstimate>('fetch_dislike_estimate', { videoUrl: urlOrId });
  }
  return webLookup<DislikeEstimate>('dislike', urlOrId);
}
