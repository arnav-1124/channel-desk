import {
  ChannelMetaSchema,
  ContentItemMetaSchema,
  ReviewNoteSchema,
  type ChannelMeta,
  type ContentItemMeta,
  type ContentKind,
  type DiscoveredAsset,
  type DiscoveredItem,
  type ReviewNote,
  type WorkspaceScan,
} from './schemas';
import { z } from 'zod';

function computeWebWarnings(item: DiscoveredItem): string[] {
  if (item.meta.status === 'published' || item.meta.archived) return [];
  const warnings: string[] = [];
  const hasKind = (k: DiscoveredAsset['kind']) => item.assets.some((a) => a.kind === k);
  const links = item.meta.cloudLinks;
  if (item.kind !== 'post') {
    if (!hasKind('video') && !links?.videoUrl) warnings.push('No Video');
    if (!hasKind('thumbnail') && !links?.thumbUrl) warnings.push('No Thumb');
  }
  if (!hasKind('script') && !item.meta.description.trim()) warnings.push('No Script');
  if (item.unresolvedNotes > 0) warnings.push(`${item.unresolvedNotes} Open Note${item.unresolvedNotes === 1 ? '' : 's'}`);
  return warnings;
}

interface DirHandleLike {
  kind: 'directory';
  name: string;
  entries(): AsyncIterable<[string, HandleLike]>;
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<DirHandleLike>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FileHandleLike>;
}

interface FileHandleLike {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

type HandleLike = DirHandleLike | FileHandleLike;

declare global {
  interface Window {
    showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirHandleLike>;
  }
}

let activeRootHandle: DirHandleLike | null = null;
const objectUrlCache = new Map<string, string>();

export function supportsWebDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

function kindToBucket(kind: ContentKind): string {
  if (kind === 'video') return 'videos';
  if (kind === 'short') return 'shorts';
  return 'posts';
}

function slugify(raw: string): string {
  const s = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return s || 'item';
}

function classifyAsset(name: string): DiscoveredAsset['kind'] {
  const lower = name.toLowerCase();
  if (/\.(mp4|mov|webm|mkv)$/.test(lower)) return 'video';
  if (/\.(mp3|wav|m4a|ogg)$/.test(lower)) return 'audio';
  if (/\.(srt|vtt|ass)$/.test(lower)) return 'caption';
  if (/\.(png|jpe?g|webp)$/.test(lower)) return 'thumbnail';
  if (lower === 'script.md' || lower === 'script.txt') return 'script';
  return 'other';
}

async function readTextIfExists(dir: DirHandleLike, name: string): Promise<string | null> {
  try {
    const fh = await dir.getFileHandle(name);
    const file = await fh.getFile();
    return await file.text();
  } catch {
    return null;
  }
}

async function writeTextFile(dir: DirHandleLike, name: string, content: string): Promise<void> {
  const fh = await dir.getFileHandle(name, { create: true });
  const writable = await fh.createWritable();
  await writable.write(content);
  await writable.close();
}

async function getSubdirIfExists(parent: DirHandleLike, name: string): Promise<DirHandleLike | null> {
  try {
    return await parent.getDirectoryHandle(name);
  } catch {
    return null;
  }
}

async function resolveAssetUrl(dir: DirHandleLike, fileName: string, key: string): Promise<string> {
  const existing = objectUrlCache.get(key);
  if (existing) return existing;
  try {
    const fh = await dir.getFileHandle(fileName);
    const file = await fh.getFile();
    const url = URL.createObjectURL(file);
    objectUrlCache.set(key, url);
    return url;
  } catch {
    return '';
  }
}

async function scanGroup(
  root: DirHandleLike,
  groupName: 'channels' | 'watchlist',
): Promise<{ channels: ChannelMeta[]; items: DiscoveredItem[]; warnings: string[] }> {
  const channels: ChannelMeta[] = [];
  const items: DiscoveredItem[] = [];
  const warnings: string[] = [];
  const groupDir = await getSubdirIfExists(root, groupName);
  if (!groupDir) return { channels, items, warnings };

  for await (const [chName, chHandle] of groupDir.entries()) {
    if (chHandle.kind !== 'directory' || chName.startsWith('.')) continue;
    const rawMeta = await readTextIfExists(chHandle, 'channel.json');
    let channelMeta: ChannelMeta;
    if (rawMeta) {
      try {
        const parsed = ChannelMetaSchema.safeParse({
          ...JSON.parse(rawMeta),
          slug: chName,
          role: groupName === 'watchlist' ? 'watchlist' : 'owned',
        });
        channelMeta = parsed.success
          ? parsed.data
          : ChannelMetaSchema.parse({ slug: chName, name: chName, role: groupName === 'watchlist' ? 'watchlist' : 'owned' });
      } catch {
        warnings.push(`${groupName}/${chName}/channel.json could not be parsed`);
        channelMeta = ChannelMetaSchema.parse({ slug: chName, name: chName, role: groupName === 'watchlist' ? 'watchlist' : 'owned' });
      }
    } else {
      channelMeta = ChannelMetaSchema.parse({ slug: chName, name: chName, role: groupName === 'watchlist' ? 'watchlist' : 'owned' });
    }

    const assetsDir = await getSubdirIfExists(chHandle, 'assets');
    if (assetsDir) {
      for await (const [fName, fHandle] of assetsDir.entries()) {
        if (fHandle.kind !== 'file') continue;
        const lower = fName.toLowerCase();
        if (lower.startsWith('banner.') && !channelMeta.bannerPath) {
          channelMeta.bannerPath = await resolveAssetUrl(assetsDir, fName, `${groupName}/${chName}/assets/${fName}`);
        } else if (lower.startsWith('avatar.') && !channelMeta.avatarPath) {
          channelMeta.avatarPath = await resolveAssetUrl(assetsDir, fName, `${groupName}/${chName}/assets/${fName}`);
        }
      }
    }

    const historyText = await readTextIfExists(chHandle, 'stats-history.json');
    if (historyText) {
      try {
        channelMeta.statsHistory = JSON.parse(historyText);
      } catch { /* ignore invalid history */ }
    }

    channels.push(channelMeta);

    for (const [bucket, kind] of [
      ['videos', 'video'],
      ['shorts', 'short'],
      ['posts', 'post'],
    ] as const) {
      const bucketDir = await getSubdirIfExists(chHandle, bucket);
      if (!bucketDir) continue;
      for await (const [itemSlug, itemHandle] of bucketDir.entries()) {
        if (itemHandle.kind !== 'directory' || itemSlug.startsWith('.')) continue;
        const assets: DiscoveredAsset[] = [];
        let hasMetaJson = false;
        let metaText: string | null = null;
        let notesText: string | null = null;

        for await (const [fName, fHandle] of itemHandle.entries()) {
          if (fHandle.kind !== 'file') continue;
          const file = await fHandle.getFile();
          const aKind = classifyAsset(fName);
          if (fName === 'meta.json') {
            hasMetaJson = true;
            metaText = await file.text();
          } else if (fName === 'review-notes.json') {
            notesText = await file.text();
          }
          assets.push({
            name: fName,
            path: `${groupName}/${chName}/${bucket}/${itemSlug}/${fName}`,
            kind: aKind,
            sizeBytes: file.size,
          });
        }

        let meta: ContentItemMeta;
        if (metaText) {
          try {
            const parsed = ContentItemMetaSchema.safeParse({
              ...JSON.parse(metaText),
              slug: itemSlug,
              channelSlug: chName,
              kind,
            });
            meta = parsed.success
              ? parsed.data
              : ContentItemMetaSchema.parse({ slug: itemSlug, channelSlug: chName, kind, title: itemSlug });
          } catch {
            meta = ContentItemMetaSchema.parse({ slug: itemSlug, channelSlug: chName, kind, title: itemSlug });
          }
        } else {
          meta = ContentItemMetaSchema.parse({ slug: itemSlug, channelSlug: chName, kind, title: itemSlug });
        }

        let unresolvedNotes = 0;
        if (notesText) {
          try {
            const parsedNotes = z.array(ReviewNoteSchema).safeParse(JSON.parse(notesText));
            if (parsedNotes.success) unresolvedNotes = parsedNotes.data.filter((n) => !n.resolved).length;
          } catch { /* ignore */ }
        }

        const item: DiscoveredItem = {
          slug: itemSlug,
          channelSlug: chName,
          kind,
          folderPath: `${groupName}/${chName}/${bucket}/${itemSlug}`,
          meta,
          assets,
          hasMetaJson,
          unresolvedNotes,
          warnings: [],
        };
        item.warnings = computeWebWarnings(item);
        items.push(item);
      }
    }
  }

  return { channels, items, warnings };
}

function assertRoot(): DirHandleLike {
  if (!activeRootHandle) {
    throw new Error('Pick a folder first in your browser.');
  }
  return activeRootHandle;
}

export async function pickWebRootFolder(): Promise<string | null> {
  if (!supportsWebDirectoryPicker()) {
    throw new Error('Your browser does not support direct folder access. Use Chrome/Edge or download the Desktop App.');
  }
  try {
    const handle = await window.showDirectoryPicker!({ mode: 'readwrite' });
    activeRootHandle = handle;
    for (const url of objectUrlCache.values()) URL.revokeObjectURL(url);
    objectUrlCache.clear();
    return handle.name;
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null;
    throw e;
  }
}

export async function scanWebWorkspace(): Promise<WorkspaceScan> {
  const root = assertRoot();
  const owned = await scanGroup(root, 'channels');
  const watch = await scanGroup(root, 'watchlist');
  return {
    rootPath: root.name,
    scannedAt: new Date().toISOString(),
    channels: owned.channels,
    items: owned.items,
    watchlistChannels: watch.channels,
    watchlistItems: watch.items,
    warnings: [...owned.warnings, ...watch.warnings],
  };
}

export async function createWebChannel(input: { name: string; slug?: string; handle?: string; language: string }): Promise<ChannelMeta> {
  const root = assertRoot();
  const slug = slugify(input.slug || input.name);
  const channelsDir = await root.getDirectoryHandle('channels', { create: true });
  const chDir = await channelsDir.getDirectoryHandle(slug, { create: true });
  await Promise.all([
    chDir.getDirectoryHandle('videos', { create: true }),
    chDir.getDirectoryHandle('shorts', { create: true }),
    chDir.getDirectoryHandle('posts', { create: true }),
    chDir.getDirectoryHandle('assets', { create: true }),
  ]);
  const meta = ChannelMetaSchema.parse({
    slug,
    name: input.name,
    handle: input.handle || null,
    language: input.language || 'en',
    role: 'owned',
    updatedAt: new Date().toISOString(),
  });
  await writeTextFile(chDir, 'channel.json', JSON.stringify(meta, null, 2));
  return meta;
}

export async function updateWebChannelMeta(meta: ChannelMeta): Promise<ChannelMeta> {
  const root = assertRoot();
  const group = meta.role === 'watchlist' ? 'watchlist' : 'channels';
  const groupDir = await root.getDirectoryHandle(group, { create: true });
  const chDir = await groupDir.getDirectoryHandle(meta.slug, { create: true });
  const saved = { ...meta, updatedAt: new Date().toISOString() };
  await writeTextFile(chDir, 'channel.json', JSON.stringify(saved, null, 2));
  return saved;
}

export async function createWebItem(input: { channelSlug: string; kind: ContentKind; title: string; slug?: string }): Promise<ContentItemMeta> {
  const root = assertRoot();
  const slug = slugify(input.slug || input.title);
  const channelsDir = await root.getDirectoryHandle('channels', { create: true });
  const chDir = await channelsDir.getDirectoryHandle(input.channelSlug, { create: true });
  const bucketDir = await chDir.getDirectoryHandle(kindToBucket(input.kind), { create: true });
  const itemDir = await bucketDir.getDirectoryHandle(slug, { create: true });
  const meta = ContentItemMetaSchema.parse({
    slug,
    channelSlug: input.channelSlug,
    kind: input.kind,
    title: input.title,
    status: 'idea',
    updatedAt: new Date().toISOString(),
  });
  await writeTextFile(itemDir, 'meta.json', JSON.stringify(meta, null, 2));
  await writeTextFile(itemDir, 'script.md', `# ${input.title}\n\n`);
  return meta;
}

export async function updateWebItemMeta(meta: ContentItemMeta): Promise<ContentItemMeta> {
  const root = assertRoot();
  const channelsDir = await root.getDirectoryHandle('channels', { create: true });
  const chDir = await channelsDir.getDirectoryHandle(meta.channelSlug, { create: true });
  const bucketDir = await chDir.getDirectoryHandle(kindToBucket(meta.kind), { create: true });
  const itemDir = await bucketDir.getDirectoryHandle(meta.slug, { create: true });
  const saved = { ...meta, updatedAt: new Date().toISOString() };
  await writeTextFile(itemDir, 'meta.json', JSON.stringify(saved, null, 2));
  return saved;
}

async function getItemDir(channelSlug: string, kind: ContentKind, itemSlug: string): Promise<DirHandleLike> {
  const root = assertRoot();
  const chDir = await (await root.getDirectoryHandle('channels')).getDirectoryHandle(channelSlug);
  return (await chDir.getDirectoryHandle(kindToBucket(kind))).getDirectoryHandle(itemSlug);
}

export async function readWebItemText(channelSlug: string, kind: ContentKind, itemSlug: string, fileName: string): Promise<string> {
  const dir = await getItemDir(channelSlug, kind, itemSlug);
  return (await readTextIfExists(dir, fileName)) ?? '';
}

export async function writeWebItemText(channelSlug: string, kind: ContentKind, itemSlug: string, fileName: string, content: string): Promise<void> {
  const dir = await getItemDir(channelSlug, kind, itemSlug);
  await writeTextFile(dir, fileName, content);
}

export async function readWebReviewNotes(channelSlug: string, kind: ContentKind, itemSlug: string): Promise<ReviewNote[]> {
  const text = await readWebItemText(channelSlug, kind, itemSlug, 'review-notes.json');
  if (!text) return [];
  try {
    const parsed = z.array(ReviewNoteSchema).safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export async function saveWebReviewNotes(channelSlug: string, kind: ContentKind, itemSlug: string, notes: ReviewNote[]): Promise<void> {
  await writeWebItemText(channelSlug, kind, itemSlug, 'review-notes.json', JSON.stringify(notes, null, 2));
}
