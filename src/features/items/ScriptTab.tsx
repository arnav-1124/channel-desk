import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { Columns2, Eye, FilePlus2, PencilLine, Save } from 'lucide-react';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import type { DiscoveredItem } from '@/lib/schemas';

export function ScriptTab({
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
  const scriptAssets = item.assets.filter((a) => a.kind === 'script');
  const [selectedFile, setSelectedFile] = useState<string>(scriptAssets[0]?.name ?? 'script.md');
  const [layout, setLayout] = useState<'split' | 'edit' | 'preview'>('split');
  const [content, setContent] = useState('');
  const [savedContent, setSavedContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    const exists = scriptAssets.some((a) => a.name === selectedFile);
    if (!exists && scriptAssets.length > 0) setSelectedFile(scriptAssets[0].name);
  }, [item.slug, scriptAssets.length]);

  useEffect(() => {
    if (!scriptAssets.some((a) => a.name === selectedFile)) {
      setContent('');
      setSavedContent('');
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    tauriStorageAdapter
      .readItemText(rootPath, item.channelSlug, item.kind, item.slug, selectedFile)
      .then((text) => {
        if (!active) return;
        setContent(text);
        setSavedContent(text);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Failed reading script file');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [rootPath, item.channelSlug, item.kind, item.slug, selectedFile]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await tauriStorageAdapter.writeItemText(rootPath, item.channelSlug, item.kind, item.slug, selectedFile, content);
      setSavedContent(content);
      await onChanged();
      notify(`Saved ${selectedFile}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFile = async () => {
    const raw = newName.trim() || 'script.md';
    const fileName = raw.endsWith('.md') || raw.endsWith('.txt') ? raw : `${raw}.md`;
    setError(null);
    try {
      await tauriStorageAdapter.writeItemText(rootPath, item.channelSlug, item.kind, item.slug, fileName, `# ${item.meta.title || item.slug}\n\n`);
      setNewName('');
      await onChanged();
      setSelectedFile(fileName);
      notify(`Created ${fileName}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed creating file');
    }
  };

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const estSeconds = Math.round((words / 130) * 60);
  const dirty = content !== savedContent;

  return (
    <div className="space-y-4 text-xs">
      {error && <div className="p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-200">{error}</div>}

      <div className="flex flex-wrap items-center gap-2">
        {scriptAssets.map((f) => (
          <button
            key={f.name}
            type="button"
            onClick={() => setSelectedFile(f.name)}
            className={`h-8 px-3 rounded-md border cursor-pointer ${
              selectedFile === f.name ? 'bg-white text-black border-white font-medium' : 'bg-surface border-white/[0.08] text-ink-secondary hover:text-white'
            }`}
          >
            {f.name}
          </button>
        ))}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-white/[0.08] bg-surface p-0.5">
            {([['edit', PencilLine, 'Edit'], ['split', Columns2, 'Split'], ['preview', Eye, 'Preview']] as const).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLayout(id)}
                className={`h-7 px-2 rounded text-[11px] inline-flex items-center gap-1 cursor-pointer ${layout === id ? 'bg-white/[0.12] text-white' : 'text-ink-muted'}`}
              >
                <Icon className="w-3 h-3" /> {label}
              </button>
            ))}
          </div>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="storyboard.md" className="w-32 h-8 px-2.5 rounded-md bg-surface border border-white/[0.08]" />
          <button type="button" onClick={() => void handleCreateFile()} className="h-8 px-2.5 rounded-md border border-white/[0.08] bg-elevated hover:bg-white/[0.08] inline-flex items-center gap-1 cursor-pointer">
            <FilePlus2 className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-surface overflow-hidden">
        <div className="px-4 py-2 border-b border-white/[0.08] flex items-center justify-between text-[11px] text-ink-muted">
          <span>
            {selectedFile} · {words} words · ~{Math.floor(estSeconds / 60)}m {estSeconds % 60}s VO
            {dirty && <span className="ml-2 text-amber-300">Unsaved</span>}
          </span>
          <button
            type="button"
            disabled={saving || !dirty}
            onClick={() => void handleSave()}
            className="h-7 px-3 rounded bg-white text-black font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
          >
            <Save className="w-3 h-3" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className={`grid ${layout === 'split' ? 'grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]' : 'grid-cols-1'}`}>
          {layout !== 'preview' && (
            <textarea
              rows={20}
              disabled={loading}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  void handleSave();
                }
              }}
              placeholder="# Hook\nWrite your script, dialogue, and visual cues..."
              className="w-full p-4 bg-canvas text-ink-primary font-mono text-[12px] leading-relaxed focus:outline-none resize-y"
            />
          )}
          {layout !== 'edit' && (
            <article className="p-5 bg-[#0d0d10] overflow-y-auto max-h-[520px] space-y-3 text-[12.5px] leading-relaxed text-ink-secondary [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-white [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:text-white [&_h2]:pt-2 [&_strong]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:bg-white/[0.08] [&_code]:px-1 [&_code]:rounded [&_blockquote]:border-l-2 [&_blockquote]:border-white/20 [&_blockquote]:pl-3 [&_blockquote]:italic">
              {content.trim() ? <Markdown>{content}</Markdown> : <p className="text-ink-muted italic">Nothing to preview yet.</p>}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
