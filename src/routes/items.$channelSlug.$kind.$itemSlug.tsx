import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, FolderOpen } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { KindBadge } from '@/features/dashboard/ItemCard';
import { ScriptTab } from '@/features/items/ScriptTab';
import { MediaTab } from '@/features/items/MediaTab';
import { MetadataTab } from '@/features/items/MetadataTab';
import { AudioCaptionsTab } from '@/features/items/AudioCaptionsTab';
import { ReviewNotesTab } from '@/features/items/ReviewNotesTab';
import { UploadPackTab } from '@/features/items/UploadPackTab';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import type { ContentKind } from '@/lib/schemas';

export const Route = createFileRoute('/items/$channelSlug/$kind/$itemSlug')({
  component: ItemWorkspacePage,
});

const TABS = [
  { id: 'script', label: 'Script & Notes' },
  { id: 'media', label: 'Media & Thumbs' },
  { id: 'metadata', label: 'Metadata & SEO' },
  { id: 'audio', label: 'Audio & Captions' },
  { id: 'review', label: 'Review Notes' },
  { id: 'pack', label: 'Upload Pack' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function ItemWorkspacePage() {
  const { channelSlug, kind, itemSlug } = Route.useParams();
  const { scan, rescan, updateItem, notify } = useWorkspace();
  const [tab, setTab] = useState<TabId>('metadata');

  const item = scan?.items.find((i) => i.channelSlug === channelSlug && i.kind === (kind as ContentKind) && i.slug === itemSlug);
  const channel = scan?.channels.find((c) => c.slug === channelSlug);

  if (!scan || !item) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-3 text-xs">
        <Link to="/content" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Content Board
        </Link>
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          Item not found in connected folder. Connect the folder on Overview and try again.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Link to="/content" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Content Board
          </Link>
          <button
            type="button"
            onClick={() => void tauriStorageAdapter.revealFolder(item.folderPath).catch((e) => notify(e instanceof Error ? e.message : 'Failed opening folder'))}
            className="h-7 px-2.5 rounded-md border border-border bg-secondary text-foreground text-[0.6875rem] inline-flex items-center gap-1.5 cursor-pointer hover:bg-accent"
          >
            <FolderOpen className="w-3 h-3 text-amber-500" /> Open Folder
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <KindBadge kind={item.kind} />
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{item.meta.title || item.slug}</h1>
          <span className="text-xs text-muted-foreground">· {channel?.name ?? item.channelSlug}</span>
        </div>

        <nav className="flex flex-wrap gap-1 border-b border-border">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs border-b-2 -mb-px transition-colors cursor-pointer ${
                tab === t.id ? 'border-foreground text-foreground font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
              {t.id === 'review' && item.unresolvedNotes > 0 && (
                <span className="ml-1.5 px-1.5 py-px rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[0.625rem]">
                  {item.unresolvedNotes}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'script' && <ScriptTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
      {tab === 'media' && <MediaTab rootPath={scan.rootPath} item={item} channel={channel} />}
      {tab === 'metadata' && <MetadataTab item={item} channel={channel} onSave={updateItem} />}
      {tab === 'audio' && <AudioCaptionsTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
      {tab === 'review' && <ReviewNotesTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
      {tab === 'pack' && <UploadPackTab rootPath={scan.rootPath} item={item} channel={channel} onChanged={rescan} notify={notify} />}
    </div>
  );
}
