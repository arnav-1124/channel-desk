import { z } from 'zod';

/**
 * Zod v4 schemas matching the Rust backend (`src-tauri/src/models/mod.rs`)
 * and local-first folder contract (`.agent/rules/03-local-first-data-contract.md`).
 */

export const AppConfigSchema = z.object({
  lastRootPath: z.string().nullable().default(null),
  recentRoots: z.array(z.string()).default([]),
});
export type AppConfig = z.infer<typeof AppConfigSchema>;

export const ContentKindSchema = z.enum(['video', 'short', 'post']);
export type ContentKind = z.infer<typeof ContentKindSchema>;

export const ContentStatusSchema = z.enum([
  'idea',
  'script',
  'audio',
  'production',
  'edit',
  'review',
  'ready',
  'published',
]);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const STATUS_ORDER: ContentStatus[] = [
  'idea',
  'script',
  'audio',
  'production',
  'edit',
  'review',
  'ready',
  'published',
];

export const STATUS_LABELS: Record<ContentStatus, string> = {
  idea: 'Idea',
  script: 'Script',
  audio: 'Audio',
  production: 'Production',
  edit: 'Edit',
  review: 'Review',
  ready: 'Ready',
  published: 'Published',
};

export const ChannelPublicStatsSchema = z.object({
  subscriberText: z.string().nullable().optional(),
  subscriberCount: z.number().nullable().optional(),
  totalViewsText: z.string().nullable().optional(),
  videoCountText: z.string().nullable().optional(),
  joinDateText: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  channelId: z.string().nullable().optional(),
  externalLinks: z.array(z.string()).default([]),
  fetchedAt: z.string().nullable().optional(),
});
export type ChannelPublicStats = z.infer<typeof ChannelPublicStatsSchema>;

export const ChannelStatsSnapshotSchema = z.object({
  date: z.string(),
  subscriberCount: z.number().nullable().optional(),
  subscriberText: z.string().nullable().optional(),
  totalViewsText: z.string().nullable().optional(),
  itemsCount: z.number().int().nonnegative().default(0),
});
export type ChannelStatsSnapshot = z.infer<typeof ChannelStatsSnapshotSchema>;

export const ChannelMetaSchema = z.object({
  slug: z.string().min(1, { error: 'Channel folder name is required' }),
  name: z.string().min(1, { error: 'Channel name is required' }),
  handle: z.string().nullable().optional(),
  language: z.string().default('hi'),
  role: z.enum(['owned', 'watchlist']).optional().default('owned'),
  defaultDescriptionFooter: z.string().default(''),
  defaultTags: z.array(z.string()).default([]),
  madeForKidsDefault: z.boolean().default(false),
  bannerPath: z.string().nullable().optional(),
  avatarPath: z.string().nullable().optional(),
  publicStats: ChannelPublicStatsSchema.nullable().optional(),
  statsHistory: z.array(ChannelStatsSnapshotSchema).optional().default([]),
  updatedAt: z.string().nullable().optional(),
});
export type ChannelMeta = z.infer<typeof ChannelMetaSchema>;

export const CloudLinksSchema = z.object({
  videoUrl: z.string().nullable().optional(),
  audioUrl: z.string().nullable().optional(),
  thumbUrl: z.string().nullable().optional(),
  captionsUrl: z.string().nullable().optional(),
});
export type CloudLinks = z.infer<typeof CloudLinksSchema>;

export const ContentItemMetaSchema = z.object({
  slug: z.string().min(1),
  channelSlug: z.string().min(1),
  kind: ContentKindSchema,
  title: z.string().max(100, { error: 'Title exceeds 100-character YouTube limit' }).default(''),
  status: ContentStatusSchema.default('idea'),
  description: z.string().max(5000, { error: 'Description exceeds 5000-character limit' }).default(''),
  tags: z.array(z.string()).default([]),
  hashtags: z.array(z.string()).default([]),
  pinnedComment: z.string().default(''),
  madeForKids: z.boolean().nullable().default(null),
  category: z.string().default('Entertainment'),
  language: z.string().default('hi'),
  scheduledFor: z.string().nullable().default(null),
  publishedUrl: z.url({ error: 'Enter a valid URL (https://...)' }).nullable().default(null),
  position: z.number().nullable().optional().default(null),
  archived: z.boolean().optional().default(false),
  viewCount: z.number().nullable().optional(),
  likeCount: z.number().nullable().optional(),
  commentCount: z.number().nullable().optional(),
  durationSeconds: z.number().nullable().optional(),
  cloudLinks: CloudLinksSchema.nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type ContentItemMeta = z.infer<typeof ContentItemMetaSchema>;

export const ReviewNoteSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().default('00:00'),
  text: z.string().min(1, { error: 'Note text cannot be empty' }),
  resolved: z.boolean().default(false),
  createdAt: z.string(),
});
export type ReviewNote = z.infer<typeof ReviewNoteSchema>;

export const DiscoveredAssetSchema = z.object({
  name: z.string().min(1),
  path: z.string().min(1),
  kind: z.enum(['video', 'audio', 'caption', 'thumbnail', 'script', 'other']),
  sizeBytes: z.number().nonnegative(),
});
export type DiscoveredAsset = z.infer<typeof DiscoveredAssetSchema>;

export const DiscoveredItemSchema = z.object({
  slug: z.string().min(1),
  channelSlug: z.string().min(1),
  kind: ContentKindSchema,
  folderPath: z.string().min(1),
  hasMetaJson: z.boolean(),
  unresolvedNotes: z.number().int().nonnegative().default(0),
  meta: ContentItemMetaSchema,
  assets: z.array(DiscoveredAssetSchema),
  warnings: z.array(z.string()),
});
export type DiscoveredItem = z.infer<typeof DiscoveredItemSchema>;

export const WorkspaceScanSchema = z.object({
  rootPath: z.string().min(1),
  scannedAt: z.string(),
  channels: z.array(ChannelMetaSchema),
  items: z.array(DiscoveredItemSchema),
  watchlistChannels: z.array(ChannelMetaSchema).optional().default([]),
  watchlistItems: z.array(DiscoveredItemSchema).optional().default([]),
  warnings: z.array(z.string()),
});
export type WorkspaceScan = z.infer<typeof WorkspaceScanSchema>;
