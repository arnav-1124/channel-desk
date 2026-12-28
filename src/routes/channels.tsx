import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { createFileRoute } from '@tanstack/react-router';
import {
  CloudDownload,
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
import { ChannelItemsPanel } from '@/features/channels/ChannelItemsPanel';
import { ImportChannelModal } from '@/features/channels/ImportChannelModal';
import { SnapshotGrowthCard } from '@/features/channels/SnapshotGrowthCard';
import { CreateChannelModal } from '@/features/dashboard/CreateModals';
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
  const [bulkStatus, setBulkStatus] = useState<string | null>(null);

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

  const refreshTargets = activeList.filter((c) => Boolean(c.handle?.trim()));

  const handleRefreshAll = async () => {
    if (!scan || refreshTargets.length === 0 || bulkStatus) return;
    if (!isTauriRuntime()) {
      notify('Bulk channel refresh requires the Desktop App.');
      return;
    }
    let okCount = 0;
    let failCount = 0;
    for (let i = 0; i < refreshTargets.length; i += 1) {
      const ch = refreshTargets[i];
      setBulkStatus(`Refreshing ${i + 1}/${refreshTargets.length}: ${ch.handle}`);
      try {
        await invoke('import_channel_by_handle', {
          rootPath: scan.rootPath,
          handle: ch.handle,
          maxVideos: 30,
          maxShorts: 30,
          includeThumbnails: false,
          role: roleTab,
        });
        okCount += 1;
      } catch {
        failCount += 1;
      }
    }
    setBulkStatus(null);
    await rescan(true);
    notify(
      failCount === 0
        ? `Refreshed all ${okCount} channel(s) & saved today's snapshots`
        : `Refreshed ${okCount}/${refreshTargets.length} channel(s) (${failCount} failed)`,
    );
  };

  const stats = activeChannel?.publicStats;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Channels</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your own channels and keep a separate Watchlist to study competitors or inspiration channels.
          </p>
        </div>
        {scan && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {refreshTargets.length > 0 && (
              <Tooltip content="Re-fetch public stats & recent uploads for every channel in this tab and save today's snapshot" side="bottom">
                <button
                  type="button"
                  disabled={Boolean(bulkStatus)}
                  onClick={() => void handleRefreshAll()}
                  className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${bulkStatus ? 'animate-spin' : ''}`} />
                  {bulkStatus ?? `Refresh All (${refreshTargets.length})`}
                </button>
              </Tooltip>
            )}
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
      <div className="inline-flex rounded-lg border border-border bg-card p-1 gap-1">
        <button
          type="button"
          onClick={() => setRoleTab('owned')}
          className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            roleTab === 'owned' ? 'bg-accent text-accent-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Tv className="w-3.5 h-3.5 text-rose-500" /> My Channels
          <span className="text-[0.625rem] px-1.5 py-px rounded-sm bg-secondary text-foreground tabular-nums">{ownedChannels.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setRoleTab('watchlist')}
          className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            roleTab === 'watchlist' ? 'bg-accent text-accent-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-sky-500" /> Watchlist
          <span className="text-[0.625rem] px-1.5 py-px rounded-sm bg-sky-500/15 text-sky-700 dark:text-sky-300 tabular-nums">{watchChannels.length}</span>
        </button>
      </div>

      {!scan || activeList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-xs text-muted-foreground text-center space-y-3">
          <p className="text-sm font-medium text-foreground">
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
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              {roleTab === 'watchlist' ? 'Add Competitor to Watchlist' : 'Import My Channel'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5">
          <div className="rounded-xl border border-border bg-card p-2 space-y-1 self-start">
            {activeList.map((ch) => (
              <button
                key={ch.slug}
                type="button"
                onClick={() => setSelectedSlug(ch.slug)}
                className={`w-full px-2.5 py-2 rounded-md text-left text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                  ch.slug === activeSlug ? 'bg-accent text-accent-foreground font-medium' : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                }`}
              >
                {ch.avatarPath ? (
                  <img src={tauriStorageAdapter.toMediaUrl(ch.avatarPath)} alt={ch.name} className="w-6 h-6 rounded-full object-cover shrink-0 border border-border" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-secondary text-foreground text-[0.5625rem] font-bold flex items-center justify-center shrink-0">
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
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="relative group">
                  <ChannelBanner bannerPath={activeChannel.bannerPath} name={activeChannel.name} />
                  <div className="absolute top-2.5 right-2.5 z-20 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Tooltip content="Replace channel banner image (PNG, JPG, WEBP)" side="bottom">
                      <button
                        type="button"
                        onClick={() => void handleUploadBranding('banner')}
                        className="h-7 px-2.5 rounded-md bg-popover/90 border border-border text-[0.6875rem] text-popover-foreground inline-flex items-center gap-1 cursor-pointer hover:bg-popover"
                      >
                        <ImagePlus className="w-3 h-3 text-sky-500" /> Banner
                      </button>
                    </Tooltip>
                    <Tooltip content="Replace channel profile picture (PNG, JPG, WEBP)" side="bottom">
                      <button
                        type="button"
                        onClick={() => void handleUploadBranding('avatar')}
                        className="h-7 px-2.5 rounded-md bg-popover/90 border border-border text-[0.6875rem] text-popover-foreground inline-flex items-center gap-1 cursor-pointer hover:bg-popover"
                      >
                        <ImagePlus className="w-3 h-3 text-rose-500" /> Photo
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
                        className="w-18 h-18 -mt-10 rounded-full object-cover border-4 border-card bg-background shadow-lg shrink-0"
                      />
                    ) : (
                      <div className="w-18 h-18 -mt-10 rounded-full border-4 border-card bg-secondary text-foreground flex items-center justify-center text-lg font-bold shrink-0">
                        {activeChannel.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-base font-semibold text-foreground truncate">{activeChannel.name}</div>
                        {roleTab === 'watchlist' && (
                          <span className="px-1.5 py-px rounded-sm bg-sky-500/15 border border-sky-500/30 text-[0.625rem] text-sky-700 dark:text-sky-300 shrink-0">
                            Watchlist
                          </span>
                        )}
                      </div>
                      <div className="text-[0.6875rem] text-muted-foreground font-mono truncate">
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
                          className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3 text-cyan-500" /> Refresh Stats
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
                        className="h-7 w-7 shrink-0 rounded-md border border-border bg-secondary hover:bg-rose-500/10 hover:border-rose-500/30 text-rose-500 flex items-center justify-center cursor-pointer"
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

              {/* Growth Snapshots & Upload Cadence */}
              <SnapshotGrowthCard
                history={activeChannel.statsHistory ?? []}
                items={channelItems}
              />

              {/* Editable Defaults (My Channels) */}
              {roleTab === 'owned' && (
                <div className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
                  {error && <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive">{error}</div>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1">
                      <span className="text-muted-foreground">Channel Name</span>
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground" />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-muted-foreground">Handle</span>
                      <input value={draft.handle ?? ''} onChange={(e) => setDraft({ ...draft, handle: e.target.value || null })} placeholder="@handle" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground" />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-muted-foreground">Default Language</span>
                      <input value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground" />
                    </label>
                    <div className="flex items-center justify-between gap-3 pt-4 px-1">
                      <span className="text-muted-foreground">Default &ldquo;Made for Kids&rdquo;</span>
                      <Switch checked={draft.madeForKidsDefault} onCheckedChange={(v) => setDraft({ ...draft, madeForKidsDefault: v })} ariaLabel="Default Made for Kids" />
                    </div>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-muted-foreground">Default Tags (comma separated)</span>
                    <input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-muted-foreground">Default Description Footer</span>
                    <textarea rows={4} value={draft.defaultDescriptionFooter} onChange={(e) => setDraft({ ...draft, defaultDescriptionFooter: e.target.value })} className="w-full p-3 rounded-md bg-background border border-input text-foreground font-mono text-[0.6875rem]" />
                  </label>
                  <div className="flex justify-end">
                    <button type="button" disabled={saving} onClick={() => void handleSave()} className="h-8 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
                      <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Defaults'}
                    </button>
                  </div>
                </div>
              )}

              <ChannelItemsPanel
                channelSlug={activeChannel.slug}
                role={roleTab}
                items={channelItems}
              />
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
          <button type="button" onClick={() => setConfirmTrash(false)} className="h-8 px-3 rounded-md border border-border bg-secondary text-foreground hover:bg-accent cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={() => void handleConfirmTrash()} className="h-8 px-3.5 rounded-md bg-destructive hover:opacity-90 text-destructive-foreground font-medium cursor-pointer">
            Move to Recycle
          </button>
        </div>
      </Dialog>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
      <div className="text-[0.625rem] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className="text-sm font-semibold text-foreground mt-0.5 truncate">{value}</div>
    </div>
  );
}
