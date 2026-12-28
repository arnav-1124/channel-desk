import { useMemo, useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

const LIMIT = 5000;

export function DescriptionTemplateTool() {
  const { notify } = useWorkspace();
  const [hook, setHook] = useState('Learn the exact workflow to plan, edit, and publish YouTube videos faster in 2026.');
  const [links, setLinks] = useState('Tools mentioned: https://example.com\nMy channel checklist: https://example.com/checklist');
  const [chapters, setChapters] = useState('00:00 Intro\n01:20 Setup\n04:10 Walkthrough\n08:30 Final Tips');
  const [socials, setSocials] = useState('Business / Collabs: hello@example.com\nInstagram: @yourhandle');
  const [hashtags, setHashtags] = useState('#youtube #creatortips #workflow');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    const sections = [
      hook.trim(),
      links.trim() ? `Resources & Links:\n${links.trim()}` : '',
      chapters.trim() ? `Chapters:\n${chapters.trim()}` : '',
      socials.trim() ? `Connect:\n${socials.trim()}` : '',
      hashtags.trim(),
    ].filter(Boolean);
    return sections.join('\n\n');
  }, [hook, links, chapters, socials, hashtags]);

  const over = output.length > LIMIT;

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    notify('Copied YouTube description');
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
          <FileText className="w-4 h-4 text-sky-500 shrink-0" />
          <span>Structured Sections</span>
        </div>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Opening Hook (first 2 lines — shown before &ldquo;Show more&rdquo;)</span>
          <textarea rows={2} value={hook} onChange={(e) => setHook(e.target.value)} className="w-full p-2.5 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Resources / Links</span>
          <textarea rows={2} value={links} onChange={(e) => setLinks(e.target.value)} className="w-full p-2.5 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Chapters (00:00+)</span>
          <textarea rows={3} value={chapters} onChange={(e) => setChapters(e.target.value)} className="w-full p-2.5 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Socials &amp; Contact</span>
          <textarea rows={2} value={socials} onChange={(e) => setSocials(e.target.value)} className="w-full p-2.5 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Hashtags (3–5 recommended)</span>
          <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Ready-to-Paste Description</h2>
            <span className={`font-mono text-[0.6875rem] ${over ? 'text-destructive' : 'text-muted-foreground'}`}>
              {output.length} / {LIMIT} chars
            </span>
          </div>
          <button
            type="button"
            disabled={!output}
            onClick={() => void copy()}
            className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Description'}
          </button>
        </div>

        <pre className="flex-1 min-h-[260px] rounded-lg border border-border bg-background p-3.5 font-mono text-[0.71875rem] text-foreground whitespace-pre-wrap overflow-auto leading-relaxed">
          {output || 'Fill in any section on the left to assemble your description.'}
        </pre>
      </section>
    </div>
  );
}
