import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Check, Copy, Info, Star } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Tooltip } from '@/components/ui/Tooltip';
import { ExtensionStatusCard } from '@/features/tools/ExtensionStatusCard';
import { SourceBadge, ToolIcon } from '@/features/tools/SourceBadge';
import { ToolRenderer } from '@/features/tools/ToolRenderer';
import { findToolBySlug, getRelatedTools } from '@/lib/toolCatalog';

export const Route = createFileRoute('/tools/$toolSlug')({
  component: ToolDetailPage,
});

const FAV_KEY = 'channeldesk.tools.favs.v1';

function readFavs(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAV_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function ToolDetailPage() {
  const { toolSlug } = Route.useParams();
  const { notify } = useWorkspace();
  const [favs, setFavs] = useState<string[]>(readFavs);
  const [copiedLink, setCopiedLink] = useState(false);

  const tool = findToolBySlug(toolSlug);
  if (!tool) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-3 text-xs">
        <Link to="/tools" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Tools
        </Link>
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          Tool not found. Pick any tool from the directory.
        </div>
      </div>
    );
  }

  const isFav = favs.includes(tool.slug);
  const related = getRelatedTools(tool, 6);

  const toggleFav = () => {
    setFavs((prev) => {
      const next = prev.includes(tool.slug) ? prev.filter((s) => s !== tool.slug) : [...prev, tool.slug];
      try { window.localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* noop */ }
      notify(next.includes(tool.slug) ? `Saved "${tool.name}"` : `Removed bookmark`);
      return next;
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      notify('Copied tool link');
      window.setTimeout(() => setCopiedLink(false), 1400);
    } catch { /* ignore */ }
  };

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-5xl mx-auto space-y-6">
      {/* Visible SEO Breadcrumbs */}
      <nav aria-label="Tool breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/tools" className="hover:text-foreground inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> All Tools
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate">{tool.name}</span>
      </nav>

      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-secondary border border-border flex items-center justify-center shrink-0">
              <ToolIcon tool={tool} className="w-4.5 h-4.5" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">{tool.name}</h1>
            <SourceBadge type={tool.sourceBadge} />
          </div>
          <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">{tool.shortDesc}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Tooltip content={isFav ? 'Remove from Saved Tools' : 'Bookmark this tool locally'} side="bottom">
            <button
              type="button"
              onClick={toggleFav}
              className="h-8 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-xs text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'}`} />
              {isFav ? 'Saved' : 'Save'}
            </button>
          </Tooltip>
          <Tooltip content="Copy direct link to this tool" side="bottom">
            <button
              type="button"
              onClick={() => void copyLink()}
              className="h-8 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-xs text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-sky-500" />}
              Share
            </button>
          </Tooltip>
        </div>
      </header>

      {/* Optional Browser Helper banner on Web for live public lookup tools */}
      {(tool.sourceBadge === 'Live Public Data' ||
        tool.sourceBadge === 'Public Signal' ||
        tool.sourceBadge === 'Community Est.') && <ExtensionStatusCard />}

      {/* Interactive Tool Body */}
      <ToolRenderer slug={tool.slug} />

      {/* Radical Transparency: Accuracy & Source Note */}
      <section className="rounded-xl border border-border bg-secondary/50 p-4 flex items-start gap-2.5 text-xs">
        <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-foreground">Data Source &amp; Accuracy Note</div>
          <p className="text-muted-foreground leading-relaxed">{tool.accuracyNote}</p>
        </div>
      </section>

      {/* SEO-Rich How To + FAQ (Beats TubePilot's missing guides & FAQs!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <section className="rounded-xl border border-border bg-card p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-foreground">How to Use {tool.name}</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
            {tool.howTo.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Frequently Asked Questions</h2>
          <div className="space-y-2.5">
            {tool.faq.map((item) => (
              <div key={item.q} className="space-y-0.5">
                <h3 className="font-semibold text-foreground">{item.q}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Related Tools Internal Linking Grid */}
      <section className="space-y-3 pt-2">
        <h2 className="text-sm font-semibold text-foreground">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {related.map((rt) => (
            <Link
              key={rt.slug}
              to="/tools/$toolSlug"
              params={{ toolSlug: rt.slug }}
              className="rounded-xl border border-border bg-card hover:border-foreground/30 p-3.5 flex items-start gap-2.5 transition-colors"
            >
              <div className="w-7 h-7 rounded-md bg-secondary border border-border flex items-center justify-center shrink-0">
                <ToolIcon tool={rt} className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground truncate">{rt.name}</div>
                <div className="text-[0.6875rem] text-muted-foreground line-clamp-2 mt-0.5">{rt.shortDesc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
