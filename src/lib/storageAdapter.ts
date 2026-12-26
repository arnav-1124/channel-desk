import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { z } from 'zod';
import {
  AppConfigSchema,
  ChannelMetaSchema,
  ContentItemMetaSchema,
  ReviewNoteSchema,
  WorkspaceScanSchema,
  type AppConfig,
  type ChannelMeta,
  type ContentItemMeta,
  type ContentKind,
  type ReviewNote,
  type WorkspaceScan,
} from './schemas';

/**
 * Adapter boundary (DECISIONS.md D-007).
 * Phase 1 uses local-first Tauri Rust commands; future YouTube API v3 / AI / yt-dlp adapters
 * plug in alongside this interface without touching UI components.
 */
export interface StorageAdapter {
  getAppConfig(): Promise<AppConfig>;
  setLastRoot(rootPath: string): Promise<AppConfig>;
  pickRootFolder(): Promise<string | null>;
  scanWorkspace(rootPath: string): Promise<WorkspaceScan>;
  createChannel(rootPath: string, input: { name: string; slug?: string; handle?: string; language: string }): Promise<ChannelMeta>;
  updateChannelMeta(rootPath: string, meta: ChannelMeta): Promise<ChannelMeta>;
  createItem(rootPath: string, input: { channelSlug: string; kind: ContentKind; title: string; slug?: string }): Promise<ContentItemMeta>;
  updateItemMeta(rootPath: string, meta: ContentItemMeta): Promise<ContentItemMeta>;
  readItemText(rootPath: string, channelSlug: string, kind: ContentKind, itemSlug: string, fileName: string): Promise<string>;
  writeItemText(rootPath: string, channelSlug: string, kind: ContentKind, itemSlug: string, fileName: string, content: string): Promise<void>;
  readReviewNotes(rootPath: string, channelSlug: string, kind: ContentKind, itemSlug: string): Promise<ReviewNote[]>;
  saveReviewNotes(rootPath: string, channelSlug: string, kind: ContentKind, itemSlug: string, notes: ReviewNote[]): Promise<void>;
  createSampleWorkspace(rootPath: string): Promise<WorkspaceScan>;
  revealFolder(targetPath: string): Promise<void>;
  toMediaUrl(absPath: string): string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

import {
  createWebChannel,
  createWebItem,
  pickWebRootFolder,
  readWebItemText,
  readWebReviewNotes,
  saveWebReviewNotes,
  scanWebWorkspace,
  supportsWebDirectoryPicker,
  updateWebChannelMeta,
  updateWebItemMeta,
  writeWebItemText,
} from './webFsAdapter';

export { supportsWebDirectoryPicker };

function assertTauri() {
  if (!isTauriRuntime()) {
    throw new Error('This action requires the ChannelDesk desktop shell (`npm run tauri dev`).');
  }
}

export const tauriStorageAdapter: StorageAdapter = {
  async getAppConfig() {
    assertTauri();
    const raw = await invoke<unknown>('get_app_config');
    return AppConfigSchema.parse(raw);
  },

  async setLastRoot(rootPath) {
    assertTauri();
    const raw = await invoke<unknown>('set_last_root', { rootPath });
    return AppConfigSchema.parse(raw);
  },

  async pickRootFolder() {
    assertTauri();
    const selected = await openDialog({
      directory: true,
      multiple: false,
      title: 'Connect ChannelDesk Root Folder',
    });
    return typeof selected === 'string' ? selected : null;
  },

  async scanWorkspace(rootPath) {
    assertTauri();
    const raw = await invoke<unknown>('scan_workspace', { rootPath });
    return WorkspaceScanSchema.parse(raw);
  },

  async createChannel(rootPath, input) {
    assertTauri();
    const raw = await invoke<unknown>('create_channel', {
      rootPath,
      name: input.name,
      slug: input.slug ?? null,
      handle: input.handle ?? null,
      language: input.language,
    });
    return ChannelMetaSchema.parse(raw);
  },

  async updateChannelMeta(rootPath, meta) {
    assertTauri();
    const raw = await invoke<unknown>('update_channel_meta', { rootPath, meta });
    return ChannelMetaSchema.parse(raw);
  },

  async createItem(rootPath, input) {
    assertTauri();
    const raw = await invoke<unknown>('create_item', {
      rootPath,
      channelSlug: input.channelSlug,
      kind: input.kind,
      title: input.title,
      slug: input.slug ?? null,
    });
    return ContentItemMetaSchema.parse(raw);
  },

  async updateItemMeta(rootPath, meta) {
    assertTauri();
    const raw = await invoke<unknown>('update_item_meta', { rootPath, meta });
    return ContentItemMetaSchema.parse(raw);
  },

  async readItemText(rootPath, channelSlug, kind, itemSlug, fileName) {
    assertTauri();
    return invoke<string>('read_item_text', { rootPath, channelSlug, kind, itemSlug, fileName });
  },

  async writeItemText(rootPath, channelSlug, kind, itemSlug, fileName, content) {
    assertTauri();
    await invoke('write_item_text', { rootPath, channelSlug, kind, itemSlug, fileName, content });
  },

  async readReviewNotes(rootPath, channelSlug, kind, itemSlug) {
    assertTauri();
    const raw = await invoke<unknown>('read_review_notes', { rootPath, channelSlug, kind, itemSlug });
    return z.array(ReviewNoteSchema).parse(raw);
  },

  async saveReviewNotes(rootPath, channelSlug, kind, itemSlug, notes) {
    assertTauri();
    await invoke('save_review_notes', { rootPath, channelSlug, kind, itemSlug, notes });
  },

  async createSampleWorkspace(rootPath) {
    assertTauri();
    const raw = await invoke<unknown>('create_sample_workspace', { rootPath });
    return WorkspaceScanSchema.parse(raw);
  },

  async revealFolder(targetPath) {
    assertTauri();
    await revealItemInDir(targetPath);
  },

  toMediaUrl(absPath) {
    if (!isTauriRuntime()) return absPath;
    return convertFileSrc(absPath);
  },
};

/** Browser File System Access API adapter (Chrome/Edge) — lets users open local/G-Drive folders right on the web! */
export const webStorageAdapter: StorageAdapter = {
  async getAppConfig() {
    return { lastRootPath: null, recentRoots: [] };
  },
  async setLastRoot(rootPath) {
    return { lastRootPath: rootPath, recentRoots: [rootPath] };
  },
  pickRootFolder: pickWebRootFolder,
  scanWorkspace: () => scanWebWorkspace(),
  createChannel: (_root, input) => createWebChannel(input),
  updateChannelMeta: (_root, meta) => updateWebChannelMeta(meta),
  createItem: (_root, input) => createWebItem(input),
  updateItemMeta: (_root, meta) => updateWebItemMeta(meta),
  readItemText: (_root, ch, kind, slug, f) => readWebItemText(ch, kind, slug, f),
  writeItemText: (_root, ch, kind, slug, f, content) => writeWebItemText(ch, kind, slug, f, content),
  readReviewNotes: (_root, ch, kind, slug) => readWebReviewNotes(ch, kind, slug),
  saveReviewNotes: (_root, ch, kind, slug, notes) => saveWebReviewNotes(ch, kind, slug, notes),
  async createSampleWorkspace() {
    await createWebChannel({ name: 'Sample Channel', language: 'en' });
    await createWebItem({ channelSlug: 'sample-channel', kind: 'video', title: 'First Video Idea' });
    return scanWebWorkspace();
  },
  async revealFolder() {
    throw new Error('Opening folders in Explorer requires the Desktop App.');
  },
  toMediaUrl(absPath) {
    return absPath;
  },
};

export const activeStorageAdapter: StorageAdapter = new Proxy({} as StorageAdapter, {
  get(_target, prop) {
    const impl = isTauriRuntime() ? tauriStorageAdapter : webStorageAdapter;
    return impl[prop as keyof StorageAdapter];
  },
});
