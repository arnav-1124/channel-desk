import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import type { DiscoveredItem, ReviewNote } from '@/lib/schemas';

export function ReviewNotesTab({
  rootPath,
  item,
  onChanged,
  notify,
}: {
  rootPath: string;
  item: DiscoveredItem;
  onChanged: () => Promise<void>;
  notify: (msg: string) => void;
}) {
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [timestamp, setTimestamp] = useState('00:00');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    tauriStorageAdapter
      .readReviewNotes(rootPath, item.channelSlug, item.kind, item.slug)
      .then((loaded) => { if (active) setNotes(loaded); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed reading review.json'); });
    return () => { active = false; };
  }, [rootPath, item.channelSlug, item.kind, item.slug]);

  const persist = async (next: ReviewNote[], msg: string) => {
    setError(null);
    try {
      await tauriStorageAdapter.saveReviewNotes(rootPath, item.channelSlug, item.kind, item.slug, next);
      setNotes(next);
      await onChanged();
      notify(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed saving review.json');
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const next: ReviewNote[] = [
      ...notes,
      {
        id: crypto.randomUUID(),
        timestamp: timestamp.trim() || '00:00',
        text: text.trim(),
        resolved: false,
        createdAt: new Date().toISOString(),
      },
    ];
    await persist(next, 'Added review note');
    setText('');
  };

  return (
    <div className="space-y-4 text-xs">
      {error && <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive">{error}</div>}

      <form onSubmit={(e) => void handleAdd(e)} className="rounded-xl border border-border bg-card p-4 flex flex-wrap gap-2">
        <input
          value={timestamp}
          onChange={(e) => setTimestamp(e.target.value)}
          placeholder="00:18"
          aria-label="Note timestamp"
          className="w-24 h-9 px-3 rounded-md bg-background border border-input text-foreground font-mono"
        />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add timestamped edit or review feedback..."
          className="flex-1 min-w-[220px] h-9 px-3 rounded-md bg-background border border-input text-foreground"
        />
        <button type="submit" className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Note
        </button>
      </form>

      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {notes.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No review notes yet — everything is stored in <code>review.json</code>.</div>
        ) : (
          notes.map((n) => (
            <div key={n.id} className="p-3.5 flex items-center gap-3">
              <button
                type="button"
                aria-label={n.resolved ? 'Mark unresolved' : 'Mark resolved'}
                onClick={() => void persist(notes.map((x) => (x.id === n.id ? { ...x, resolved: !x.resolved } : x)), n.resolved ? 'Reopened note' : 'Resolved note')}
                className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                  n.resolved ? 'bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-input text-transparent hover:border-foreground/40'
                }`}
              >
                <Check className="w-3 h-3" />
              </button>
              <span className="font-mono text-[0.6875rem] px-1.5 py-0.5 rounded-sm bg-background border border-border text-foreground shrink-0">{n.timestamp}</span>
              <span className={`flex-1 ${n.resolved ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{n.text}</span>
              <button
                type="button"
                aria-label="Delete note"
                onClick={() => void persist(notes.filter((x) => x.id !== n.id), 'Deleted note')}
                className="text-muted-foreground hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
