import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import type { ChannelMeta, ContentKind } from '@/lib/schemas';

export function CreateChannelModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (input: { name: string; slug?: string; handle?: string; language: string }) => Promise<ChannelMeta>;
}) {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [language, setLanguage] = useState('hi');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Channel name is required.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreate({ name: name.trim(), handle: handle.trim() || undefined, language });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed creating channel');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="New Channel" description="Creates channels/<slug>/ with videos, shorts, posts & assets folders.">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
        {error && <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive">{error}</div>}
        <label className="block space-y-1">
          <span className="text-muted-foreground">Channel Name</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Raat Ki Kahaniyan"
            className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-muted-foreground">Handle (optional)</span>
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@YourHandle"
              className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-muted-foreground">Primary Language</span>
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="hi / en"
              className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-8 px-3 rounded-md border border-border bg-secondary text-foreground hover:bg-accent cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="h-8 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-40 cursor-pointer">
            {busy ? 'Creating...' : 'Create Channel'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function CreateItemModal({
  channels,
  defaultChannelSlug,
  onClose,
  onCreate,
}: {
  channels: ChannelMeta[];
  defaultChannelSlug?: string;
  onClose: () => void;
  onCreate: (input: { channelSlug: string; kind: ContentKind; title: string }) => Promise<unknown>;
}) {
  const [channelSlug, setChannelSlug] = useState(defaultChannelSlug ?? channels[0]?.slug ?? '');
  const [kind, setKind] = useState<ContentKind>('video');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!channelSlug || !title.trim()) {
      setError('Select a channel and enter a title.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreate({ channelSlug, kind, title: title.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed creating item');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="New Content Item" description="Creates a dedicated folder with meta.json and starter script.md.">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
        {error && <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive">{error}</div>}
        <div className="space-y-1">
          <span className="text-muted-foreground block">Channel</span>
          <Select
            value={channelSlug}
            onValueChange={setChannelSlug}
            ariaLabel="Item channel"
            className="w-full h-9"
            options={channels.map((ch) => ({ value: ch.slug, label: ch.name }))}
          />
        </div>
        <div className="space-y-1">
          <span className="text-muted-foreground block">Format</span>
          <div className="grid grid-cols-3 gap-2">
            {(['video', 'short', 'post'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`h-8 rounded-md border text-xs capitalize cursor-pointer transition-colors ${
                  kind === k ? 'bg-primary text-primary-foreground border-primary font-medium' : 'bg-background text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <label className="block space-y-1">
          <span className="text-muted-foreground">Working Title</span>
          <input
            autoFocus
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Episode 2 — The Locked Room"
            className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-8 px-3 rounded-md border border-border bg-secondary text-foreground hover:bg-accent cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="h-8 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-40 cursor-pointer">
            {busy ? 'Creating...' : 'Create Item'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
