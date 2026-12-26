import { useEffect, useState } from 'react';
import { AudioLines, Captions, Save } from 'lucide-react';
import { parseSrtCues } from '@/lib/readiness';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import { formatBytes } from '@/lib/utils';
import type { DiscoveredItem } from '@/lib/schemas';

export function AudioCaptionsTab({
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
  const audios = item.assets.filter((a) => a.kind === 'audio');
  const captions = item.assets.filter((a) => a.kind === 'caption');
  const [selectedCap, setSelectedCap] = useState(captions[0]?.name ?? 'captions.srt');
  const [capText, setCapText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!captions.some((c) => c.name === selectedCap)) {
      if (captions.length > 0) setSelectedCap(captions[0].name);
      else setCapText('');
      return;
    }
    let active = true;
    tauriStorageAdapter
      .readItemText(rootPath, item.channelSlug, item.kind, item.slug, selectedCap)
      .then((t) => { if (active) setCapText(t); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed reading captions'); });
    return () => { active = false; };
  }, [rootPath, item.channelSlug, item.kind, item.slug, selectedCap, captions.length]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await tauriStorageAdapter.writeItemText(rootPath, item.channelSlug, item.kind, item.slug, selectedCap, capText);
      await onChanged();
      notify(`Saved ${selectedCap}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed saving captions');
    } finally {
      setSaving(false);
    }
  };

  const cues = parseSrtCues(capText);

  return (
    <div className="space-y-5 text-xs">
      {error && <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/30 text-destructive">{error}</div>}

      <section className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h2 className="font-medium text-foreground flex items-center gap-1.5">
          <AudioLines className="w-4 h-4 text-emerald-500" /> Audio Stems ({audios.length})
        </h2>
        {audios.length === 0 ? (
          <p className="text-muted-foreground">No audio files found (.wav, .mp3, .m4a, .ogg).</p>
        ) : (
          <div className="space-y-2">
            {audios.map((a) => (
              <div key={a.path} className="rounded-lg border border-border bg-background p-3 space-y-1.5">
                <div className="flex justify-between font-mono text-[0.6875rem] text-foreground">
                  <span>{a.name}</span>
                  <span className="text-muted-foreground">{formatBytes(a.sizeBytes)}</span>
                </div>
                <audio src={tauriStorageAdapter.toMediaUrl(a.path)} controls className="w-full h-8" />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium text-foreground flex items-center gap-1.5">
            <Captions className="w-4 h-4 text-sky-500" /> Captions ({cues.length} cues)
          </h2>
          <div className="flex items-center gap-2">
            {captions.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedCap(c.name)}
                className={`h-7 px-2.5 rounded-sm border text-[0.6875rem] cursor-pointer ${c.name === selectedCap ? 'bg-primary text-primary-foreground border-primary font-medium' : 'border-border text-muted-foreground hover:text-foreground'}`}
              >
                {c.name}
              </button>
            ))}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="h-7 px-3 rounded-sm bg-primary text-primary-foreground font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Save className="w-3 h-3" /> Save {selectedCap}
            </button>
          </div>
        </div>
        <textarea
          rows={8}
          value={capText}
          onChange={(e) => setCapText(e.target.value)}
          placeholder="1&#10;00:00:00,000 --> 00:00:03,000&#10;Paste or edit SRT/VTT captions..."
          className="w-full p-3 rounded-md bg-background border border-input text-foreground font-mono text-[0.71875rem] focus:outline-none focus:border-ring"
        />
        {cues.length > 0 && (
          <div className="max-h-56 overflow-y-auto rounded-md border border-border bg-background divide-y divide-border">
            {cues.map((cue) => (
              <div key={`${cue.index}-${cue.start}`} className="px-3 py-2 flex gap-3 text-[0.6875rem]">
                <span className="font-mono text-muted-foreground shrink-0 w-36">{cue.start} → {cue.end}</span>
                <span className="text-foreground">{cue.text}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
