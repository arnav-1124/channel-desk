import { invoke } from '@tauri-apps/api/core';
import { isTauriRuntime } from './storageAdapter';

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

export interface DislikeEstimate {
  id: string;
  likes: number;
  dislikes: number;
  rating: number;
  viewCount: number;
}

async function webLookup<T>(mode: 'video' | 'channel' | 'suggest' | 'dislike', target: string): Promise<T> {
  const resp = await fetch(`/api/yt-lookup?mode=${encodeURIComponent(mode)}&target=${encodeURIComponent(target)}`);
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Live lookup is unavailable in local Vite preview — deploy to Vercel or use the Desktop App.',
    );
  }
  return data as T;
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
