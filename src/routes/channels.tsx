import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { CloudDownload, Plus, Save } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { ExportBar } from '@/components/ExportBar';
import { Switch } from '@/components/ui/Switch';
import { ChannelBanner } from '@/features/channels/ChannelBanner';
import { ImportChannelModal } from '@/features/channels/ImportChannelModal';
import { CreateChannelModal } from '@/features/dashboard/CreateModals';
import { KindBadge } from '@/features/dashboard/ItemCard';
import { buildChannelExport } from '@/lib/exporters';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import { splitCsvTokens } from '@/lib/utils';
import type { ChannelMeta } from '@/lib/schemas';

export const Route = createFileRoute('/channels')({
  component: ChannelsPage,
});

function ChannelsPage() {
  const { scan, createChannel, updateChannel, rescan, notify } = useWorkspace();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<ChannelMeta | null>(null);
  const [tagsRaw, setTagsRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const activeSlug = selectedSlug ?? scan?.channels[0]?.slug ?? null;
  const activeChannel = scan?.channels.find((c) => c.slug === activeSlug) ?? null;

  useEffect(() => {
    if (activeChannel) {
      setDraft({ ...activeChannel });
      setTagsRaw(activeChannel.defaultTags.join(', '));
    } else {
      setDraft(null);
      setTagsRaw('');
    }
  }, [activeChannel?.slug, activeChannel?.updatedAt]);

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await updateChannel({ ...draft, defaultTags: splitCsvTokens(tagsRaw) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed saving channel.json');
    } finally {
      setSaving(false);
    }
  };

  const channelItems = scan?.items.filter((i) => i.channelSlug === activeSlug) ?? [];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Channels</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Preview your banner and profile picture, and set default tags and descriptions for new uploads.
          </p>
        </div>
        {scan && (
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => setShowImport(true)} className="h-8 px-3 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.08] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <CloudDownload className="w-3.5 h-3.5" /> Import from YouTube
            </button>
            <button type="button" onClick={() => setShowCreate(true)} className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> New Channel
            </button>
          </div>
        )}
      </header>

      {!scan || scan.channels.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-surface p-8 text-xs text-ink-muted text-center">
          Connect a folder and create a channel on <Link to="/" className="text-white underline">Overview</Link>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5">
          <div className="rounded-xl border border-white/[0.08] bg-surface p-2 space-y-1 self-start">
            {scan.channels.map((ch) => (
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
            <div className="space-y-5">
              {/* Real Channel Banner & Avatar Card */}
              <div className="rounded-xl border border-white/[0.08] bg-surface overflow-hidden">
                <ChannelBanner bannerPath={activeChannel.bannerPath} name={activeChannel.name} />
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
                      <div className="text-base font-semibold text-white truncate">{activeChannel.name}</div>
                      <div className="text-[11px] text-ink-muted font-mono truncate">
                        {activeChannel.handle ?? `@${activeChannel.slug}`} · {channelItems.length} item(s)
                      </div>
                    </div>
                  </div>
                  <ExportBar
                    label="Export Channel"
                    buildArtifact={(fmt) => buildChannelExport(activeChannel, channelItems, fmt)}
                    notify={notify}
                    onError={setError}
                  />
                </div>
              </div>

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

              <div className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-2">
                <div className="text-xs font-medium text-ink-secondary">Items in this channel ({channelItems.length})</div>
                {channelItems.length === 0 ? (
                  <p className="text-xs text-ink-muted">No items yet.</p>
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
          onImported={async (slug, msg) => {
            await rescan(true);
            setSelectedSlug(slug);
            notify(msg);
          }}
        />
      )}
    </div>
  );
}
