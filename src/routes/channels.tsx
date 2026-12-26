import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  CloudDownload,
  ExternalLink,
  Eye,
  ImagePlus,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Tv,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { ExportBar } from '@/components/ExportBar';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Switch';
import { Tooltip } from '@/components/ui/Tooltip';
import { ChannelBanner } from '@/features/channels/ChannelBanner';
import { ImportChannelModal } from '@/features/channels/ImportChannelModal';
import { CreateChannelModal } from '@/features/dashboard/CreateModals';
import { KindBadge } from '@/features/dashboard/ItemCard';
import { buildChannelExport } from '@/lib/exporters';
import { isTauriRuntime, tauriStorageAdapter } from '@/lib/storageAdapter';
import { splitCsvTokens } from '@/lib/utils';
import type { ChannelMeta } from '@/lib/schemas';

export const Route = createFileRoute('/channels')({
  validateSearch: (search: Record<string, unknown>): { tab?: 'watchlist'; channel?: string } => ({
    tab: search.tab === 'watchlist' ? 'watchlist' : undefined,
    channel: typeof search.channel === 'string' ? search.channel : undefined,
  }),
  component: ChannelsPage,
});

function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function ChannelsPage() {
  const params = Route.useSearch();
  const { scan, createChannel, updateChannel, rescan, notify } = useWorkspace();
  const [roleTab, setRoleTab] = useState<'owned' | 'watchlist'>(params.tab ?? 'owned');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(params.channel ?? null);
  const [draft, setDraft] = useState<ChannelMeta | null>(null);
  const [tagsRaw, setTagsRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importHandle, setImportHandle] = useState('');
  const [confirmTrash, setConfirmTrash] = useState(false);

  useEffect(() => {
    if (params.tab) setRoleTab(params.tab);
    if (params.channel) setSelectedSlug(params.channel);
  }, [params.tab, params.channel]);

  const ownedChannels = scan?.channels ?? [];
  const watchChannels = scan?.watchlistChannels ?? [];
  const activeList = roleTab === 'watchlist' ? watchChannels : ownedChannels;
  const activeSlug =
    selectedSlug && activeList.some((c) => c.slug === selectedSlug)
      ? selectedSlug
      : activeList[0]?.slug ?? null;
  const activeChannel = activeList.find((c) => c.slug === activeSlug) ?? null;

  const channelItems =
    (roleTab === 'watchlist' ? scan?.watchlistItems : scan?.items)?.filter(
      (i) => i.channelSlug === activeSlug,
    ) ?? [];

  useEffect(() => {
    if (activeChannel) {
      setDraft({ ...activeChannel });
      setTagsRaw(activeChannel.defaultTags.join(', '));
    } else {
      setDraft(null);
      setTagsRaw('');
    }
  }, [activeChannel?.slug, activeChannel?.updatedAt, roleTab]);

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await updateChannel({ ...draft, defaultTags: splitCsvTokens(tagsRaw) });
    } catch (e) {
      setError(typeof e === 'string' ? e : e instanceof Error ? e.message : 'Could not save defaults');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadBranding = async (kind: 'banner' | 'avatar') => {
    if (!scan || !activeChannel) return;
    if (!isTauriRuntime()) {
      notify('Changing local images requires the Desktop App.');
      return;
    }
    try {
      const picked = await openDialog({
        multiple: false,
        title: kind === 'banner' ? 'Choose Banner Image' : 'Choose Profile Picture',
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
      });
      if (!picked || typeof picked !== 'string') return;
      await invoke('import_channel_branding', {
        rootPath: scan.rootPath,
        role: roleTab,
        channelSlug: activeChannel.slug,
        kind,
        sourcePath: picked,
      });
      await rescan(true);
      notify(kind === 'banner' ? 'Updated banner image' : 'Updated profile picture');
    } catch (e) {
      notify(typeof e === 'string' ? e : e instanceof Error ? e.message : 'Could not update image');
    }
  };

  const handleConfirmTrash = async () => {
    if (!scan || !activeChannel || !isTauriRuntime()) return;
    try {
      await invoke('trash_channel', {
        rootPath: scan.rootPath,
        role: roleTab,
        channelSlug: activeChannel.slug,
      });
      setConfirmTrash(false);
      setSelectedSlug(null);
      await rescan(true);
      notify(`Moved "${activeChannel.name}" to Recycle folder (.trash)`);
    } catch (e) {
      notify(typeof e === 'string' ? e : e instanceof Error ? e.message : 'Could not move channel');
    }
  };

  const stats = activeChannel?.publicStats;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Channels</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Manage your own channels and keep a separate Watchlist to study competitors or inspiration channels.
          </p>
        </div>
        {scan && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Tooltip content="Pull a public channel's branding, videos, Shorts & stats from YouTube (no login)" side="bottom">
              <button
                type="button"
                onClick={() => {
                  setImportHandle('');
                  setShowImport(true);
                }}
                className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CloudDownload className="w-3.5 h-3.5" /> Import from YouTube
              </button>
            </Tooltip>
            {roleTab === 'owned' && (
              <Tooltip content="Create a brand-new empty channel folder" side="bottom">
                <button
                  type="button"
                  onClick={() => setShowCreate(true)}
                  className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> New Channel
                </button>
              </Tooltip>
            )}
          </div>
        )}
      </header>

      {/* My Channels vs Watchlist Tabs */}
      <div className="inline-flex rounded-lg border border-white/[0.08] bg-surface p-1 gap-1">
        <button
          type="button"
          onClick={() => setRoleTab('owned')}
          className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            roleTab === 'owned' ? 'bg-white/[0.12] text-white font-medium' : 'text-ink-muted hover:text-white'
          }`}
        >
          <Tv className="w-3.5 h-3.5" /> My Channels
          <span className="text-[10px] px-1.5 py-px rounded bg-white/[0.08] tabular-nums">{ownedChannels.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setRoleTab('watchlist')}
          className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            roleTab === 'watchlist' ? 'bg-white/[0.12] text-white font-medium' : 'text-ink-muted hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> Watchlist
          <span className="text-[10px] px-1.5 py-px rounded bg-sky-500/20 text-sky-200 tabular-nums">{watchChannels.length}</span>
        </button>
      </div>

      {!scan || activeList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-surface p-10 text-xs text-ink-muted text-center space-y-3">
          <p className="text-sm font-medium text-ink-primary">
            {roleTab === 'watchlist' ? 'No channels in your Watchlist yet' : 'No channels yet'}
          </p>
          <p className="max-w-md mx-auto">
            {roleTab === 'watchlist'
              ? 'Click "Import from YouTube" and enter any public channel (like @aquadroppov) to track its videos, views, upload pace, and growth separately from your own channels.'
              : 'Create a new channel or import your existing YouTube channel automatically.'}
          </p>
          {scan && (
            <button
              type="button"
              onClick={() => {
                setImportHandle('');
                setShowImport(true);
              }}
              className="h-8 px-3.5 rounded-md bg-white text-black font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              {roleTab === 'watchlist' ? 'Add Competitor to Watchlist' : 'Import My Channel'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5">
          <div className="rounded-xl border border-white/[0.08] bg-surface p-2 space-y-1 self-start">
            {activeList.map((ch) => (
              <button
                key={ch.slug}
                type="button"
                onClick={() => setSelectedSlug(ch.slug)}
                className={`w-full px-2.5 py-2 rounded-md text-left text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                  ch.slug === activeSlug ? 'bg-white/[0.1] text-white font-medium' : 'text-ink-secondary hover:bg-white/[0.04]'
                }`}
              >
                {ch.avatarPath ? (
                  <img src={tauriStorageAdapter.toMediaUrl(ch.avatarPath)} alt={ch.name} className="w-6 h-6 rounded-full object-cover shrink-0 border border-white/10" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-white/10 text-[9px] font-bold flex items-center justify-center shrink-0">
                    {ch.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="truncate">{ch.name}</span>
              </button>
            ))}
          </div>

          {draft && activeChannel && (
            <div className="space-y-5 min-w-0">
              {/* Banner & Profile Picture Card */}
              <div className="rounded-xl border border-white/[0.08] bg-surface overflow-hidden">
                <div className="relative group">
                  <ChannelBanner bannerPath={activeChannel.bannerPath} name={activeChannel.name} />
                  <div className="absolute top-2.5 right-2.5 z-20 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Tooltip content="Replace channel banner image (PNG, JPG, WEBP)" side="bottom">
                      <button
                        type="button"
                        onClick={() => void handleUploadBranding('banner')}
                        className="h-7 px-2.5 rounded-md bg-black/75 border border-white/20 text-[11px] text-white inline-flex items-center gap-1 cursor-pointer hover:bg-black/90"
                      >
                        <ImagePlus className="w-3 h-3" /> Banner
                      </button>
                    </Tooltip>
                    <Tooltip content="Replace channel profile picture (PNG, JPG, WEBP)" side="bottom">
                      <button
                        type="button"
                        onClick={() => void handleUploadBranding('avatar')}
                        className="h-7 px-2.5 rounded-md bg-black/75 border border-white/20 text-[11px] text-white inline-flex items-center gap-1 cursor-pointer hover:bg-black/90"
                      >
                        <ImagePlus className="w-3 h-3" /> Photo
                      </button>
                    </Tooltip>
                  </div>
                </div>

                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 relative z-20">
                  <div className="flex items-center gap-4 min-w-0">
                    {activeChannel.avatarPath ? (
                      <img
                        src={tauriStorageAdapter.toMediaUrl(activeChannel.avatarPath)}
                        alt={activeChannel.name}
                        className="w-18 h-18 -mt-10 rounded-full object-cover border-4 border-surface bg-canvas shadow-lg shrink-0"
                      />
                    ) : (
                      <div className="w-18 h-18 -mt-10 rounded-full border-4 border-surface bg-white/10 flex items-center justify-center text-lg font-bold shrink-0">
                        {activeChannel.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-base font-semibold text-white truncate">{activeChannel.name}</div>
                        {roleTab === 'watchlist' && (
                          <span className="px-1.5 py-px rounded bg-sky-500/15 border border-sky-500/30 text-[10px] text-sky-200 shrink-0">
                            Watchlist
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted font-mono truncate">
                        {activeChannel.handle ?? `@${activeChannel.slug}`} · {channelItems.length} item(s)
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeChannel.handle && (
                      <Tooltip content="Re-fetch latest public stats & uploads and save today's snapshot" side="bottom">
                        <button
                          type="button"
                          onClick={() => {
                            setImportHandle(activeChannel.handle ?? '');
                            setShowImport(true);
                          }}
                          className="h-7 px-2.5 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.1] text-[11px] text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Refresh
                        </button>
                      </Tooltip>
                    )}
                    <ExportBar
                      label="Export"
                      buildArtifact={(fmt) => buildChannelExport(activeChannel, channelItems, fmt)}
                      notify={notify}
                      onError={setError}
                    />
                    <Tooltip content="Move channel safely to Recycle folder (.trash)" side="bottom">
                      <button
                        type="button"
                        aria-label="Move channel to Recycle folder"
                        onClick={() => setConfirmTrash(true)}
                        className="h-7 w-7 rounded-md border border-white/[0.1] bg-elevated hover:bg-red-500/15 hover:border-red-500/30 text-ink-muted hover:text-red-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>

              {/* Public Channel Stats (Watchlist & Imported Channels) */}
              {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <StatTile label="Subscribers" value={stats.subscriberText ?? '—'} />
                  <StatTile label="Total Views" value={stats.totalViewsText ?? '—'} />
                  <StatTile label="Videos Listed" value={stats.videoCountText ?? String(channelItems.length)} />
                  <StatTile label="Country / Joined" value={[stats.country, stats.joinDateText?.replace(/^Joined\s+/i, '')].filter(Boolean).join(' · ') || '—'} />
                </div>
              )}

              {/* Growth Snapshots (appears as you refresh over time) */}
              {activeChannel.statsHistory && activeChannel.statsHistory.length > 0 && (
                <div className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-2 text-xs">
                  <div className="font-medium text-ink-secondary">Tracked Snapshots ({activeChannel.statsHistory.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {activeChannel.statsHistory.slice(-8).map((snap) => (
                      <div key={snap.date} className="px-2.5 py-1.5 rounded-lg border border-white/[0.06] bg-canvas text-[11px]">
                        <span className="font-mono text-ink-muted">{snap.date}</span>
                        <span className="mx-1.5 text-white/20">·</span>
                        <span className="text-white">{snap.subscriberText ?? `${snap.itemsCount} items`}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Editable Defaults (My Channels) */}
              {roleTab === 'owned' && (
                <div className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-4 text-xs">
                  {error && <div className="p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-200">{error}</div>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1">
                      <span className="text-ink-secondary">Channel Name</span>
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1]" />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-ink-secondary">Handle</span>
                      <input value={draft.handle ?? ''} onChange={(e) => setDraft({ ...draft, handle: e.target.value || null })} placeholder="@handle" className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1]" />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-ink-secondary">Default Language</span>
                      <input value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })} className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1]" />
                    </label>
                    <div className="flex items-center justify-between gap-3 pt-4 px-1">
                      <span className="text-ink-secondary">Default &ldquo;Made for Kids&rdquo;</span>
                      <Switch checked={draft.madeForKidsDefault} onCheckedChange={(v) => setDraft({ ...draft, madeForKidsDefault: v })} ariaLabel="Default Made for Kids" />
                    </div>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-ink-secondary">Default Tags (comma separated)</span>
                    <input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-ink-secondary">Default Description Footer</span>
                    <textarea rows={4} value={draft.defaultDescriptionFooter} onChange={(e) => setDraft({ ...draft, defaultDescriptionFooter: e.target.value })} className="w-full p-3 rounded-md bg-canvas border border-white/[0.1] font-mono text-[11px]" />
                  </label>
                  <div className="flex justify-end">
                    <button type="button" disabled={saving} onClick={() => void handleSave()} className="h-8 px-4 rounded-md bg-white text-black font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
                      <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Defaults'}
                    </button>
                  </div>
                </div>
              )}

              {/* Content List (rich stats table for Watchlist, clean links for Owned) */}
              <div className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-ink-secondary">
                  <span>Items in this channel ({channelItems.length})</span>
                  {roleTab === 'owned' && (
                    <Link
                      to="/content"
                      search={{ channel: activeChannel.slug, kind: undefined }}
                      className="text-[11px] text-sky-300 hover:underline"
                    >
                      Open on Content Board →
                    </Link>
                  )}
                </div>
                {channelItems.length === 0 ? (
                  <p className="text-xs text-ink-muted">No items yet.</p>
                ) : roleTab === 'watchlist' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-white/[0.06] text-[10px] uppercase tracking-wider text-ink-muted">
                        <tr>
                          <th className="py-2 pr-3">Title</th>
                          <th className="py-2 px-2">Type</th>
                          <th className="py-2 px-2 text-right">Views</th>
                          <th className="py-2 px-2 text-right">Likes</th>
                          <th className="py-2 px-2 text-right">Length</th>
                          <th className="py-2 px-2">Uploaded</th>
                          <th className="py-2 pl-2">Link</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {channelItems.map((it) => (
                          <tr key={`${it.kind}-${it.slug}`} className="hover:bg-white/[0.025]">
                            <td className="py-2 pr-3 font-medium text-ink-primary max-w-[300px] truncate">{it.meta.title || it.slug}</td>
                            <td className="py-2 px-2"><KindBadge kind={it.kind} /></td>
                            <td className="py-2 px-2 text-right font-mono text-ink-secondary">{it.meta.viewCount?.toLocaleString() ?? '—'}</td>
                            <td className="py-2 px-2 text-right font-mono text-ink-secondary">{it.meta.likeCount?.toLocaleString() ?? '—'}</td>
                            <td className="py-2 px-2 text-right font-mono text-ink-muted">{formatDuration(it.meta.durationSeconds)}</td>
                            <td className="py-2 px-2 font-mono text-[10.5px] text-ink-muted">{it.meta.scheduledFor ?? '—'}</td>
                            <td className="py-2 pl-2">
                              {it.meta.publishedUrl ? (
                                <a href={it.meta.publishedUrl} target="_blank" rel="noreferrer" className="text-sky-300 hover:text-sky-200 inline-flex items-center">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06] text-xs">
                    {channelItems.map((it) => (
                      <Link
                        key={`${it.kind}-${it.slug}`}
                        to="/items/$channelSlug/$kind/$itemSlug"
                        params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
                        className="py-2.5 flex items-center justify-between gap-2 hover:text-white text-ink-secondary"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <KindBadge kind={it.kind} />
                          <span className="font-medium text-ink-primary truncate">{it.meta.title || it.slug}</span>
                        </span>
                        <span className="uppercase text-[10px] text-ink-muted shrink-0">{it.meta.status}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {showCreate && <CreateChannelModal onClose={() => setShowCreate(false)} onCreate={createChannel} />}
      {scan && (
        <ImportChannelModal
          open={showImport}
          onOpenChange={setShowImport}
          rootPath={scan.rootPath}
          defaultRole={roleTab}
          initialHandle={importHandle}
          onImported={async (slug, role, msg) => {
            await rescan(true);
            setRoleTab(role);
            setSelectedSlug(slug);
            notify(msg);
          }}
        />
      )}
      <Dialog
        open={confirmTrash}
        onOpenChange={setConfirmTrash}
        title="Move Channel to Recycle Folder?"
        description={`"${activeChannel?.name ?? ''}" and its folders will be safely moved into your Recycle bin (.trash). Nothing is permanently deleted.`}
      >
        <div className="flex justify-end gap-2 pt-2 text-xs">
          <button type="button" onClick={() => setConfirmTrash(false)} className="h-8 px-3 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.08] cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={() => void handleConfirmTrash()} className="h-8 px-3.5 rounded-md bg-red-500/90 hover:bg-red-500 text-white font-medium cursor-pointer">
            Move to Recycle
          </button>
        </div>
      </Dialog>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-surface px-3.5 py-2.5">
      <div className="text-[10px] text-ink-muted uppercase tracking-wider">{label}</div>
      <div className="text-sm font-semibold text-white mt-0.5 truncate">{value}</div>
    </div>
  );
}
