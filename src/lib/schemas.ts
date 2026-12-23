import { z } from 'zod';

/**
 * Zod v4 schemas matching the local-first folder contract (.agent/rules/03-local-first-data-contract.md).
 * Follows Zod v4 syntax: unified `error` parameter, top-level format helpers, `.min(1)` instead of `.nonempty()`.
 */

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

export const ChannelMetaSchema = z.object({
  slug: z.string().min(1, { error: 'Channel slug is required' }),
  name: z.string().min(1, { error: 'Channel name is required' }),
  handle: z.string().optional(),
  language: z.string().default('hi'),
  defaultDescriptionFooter: z.string().default(''),
  defaultTags: z.array(z.string()).default([]),
  madeForKidsDefault: z.boolean().default(false),
  updatedAt: z.string().optional(),
});
export type ChannelMeta = z.infer<typeof ChannelMetaSchema>;

export const ContentItemMetaSchema = z.object({
  slug: z.string().min(1),
  channelSlug: z.string().min(1),
  kind: ContentKindSchema,
  title: z.string().max(100, { error: 'Title exceeds 100-character YouTube limit' }).default(''),
  status: ContentStatusSchema.default('idea'),
  description: z.string().max(5000).default(''),
  tags: z.array(z.string()).default([]),
  hashtags: z.array(z.string()).default([]),
  pinnedComment: z.string().default(''),
  madeForKids: z.boolean().nullable().default(null),
  category: z.string().default('Entertainment'),
  language: z.string().default('hi'),
  scheduledFor: z.string().nullable().default(null),
  publishedUrl: z.url().nullable().default(null),
  updatedAt: z.string().optional(),
});
export type ContentItemMeta = z.infer<typeof ContentItemMetaSchema>;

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
  warnings: z.array(z.string()),
});
export type WorkspaceScan = z.infer<typeof WorkspaceScanSchema>;
