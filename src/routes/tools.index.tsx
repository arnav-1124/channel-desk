import { useDeferredValue, useMemo, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Bookmark, Search, Shuffle, Star } from 'lucide-react';
import { DesktopBadge, useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { Tooltip } from '@/components/ui/Tooltip';
import { SourceBadge, ToolIcon } from '@/features/tools/SourceBadge';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { TOOL_CATALOG, TOOL_CATEGORIES, type ToolCategory } from '@/lib/toolCatalog';

export const Route = createFileRoute('/tools/')({
  component: ToolsDirectoryPage,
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

function ToolsDirectoryPage() {
  const navigate = useNavigate();
  const { openDesktopOnly } = useDesktopOnly();
  const isDesktop = isTauriRuntime();
  const [category, setCategory] = useState<ToolCategory>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [favs, setFavs] = useState<string[]>(readFavs);

  const toggleFav = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFavs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try { window.localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* noop */ }
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return TOOL_CATALOG.filter((t) => {
      if (onlyFavs && !favs.includes(t.slug)) return false;
      if (category !== 'all' && !t.categories.includes(category)) return false;
      if (q && !`${t.name} ${t.shortDesc} ${t.keywords.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, deferredQuery, onlyFavs, favs]);

  const openRandom = () => {
    const pick = TOOL_CATALOG[Math.floor(Math.random() * TOOL_CATALOG.length)];
    void navigate({ to: '/tools/$toolSlug', params: { toolSlug: pick.slug } });
  };

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Creator Tools</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {TOOL_CATALOG.length} ad-free tools with no login required. Every result labels its exact source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tooltip content="Show only tools you bookmarked locally" side="bottom">
            <button
              type="button"
              onClick={() => setOnlyFavs((v) => !v)}
              className={`h-9 px-3 rounded-md border text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                onlyFavs
                  ? 'bg-primary text-primary-foreground border-primary font-medium'
                  : 'border-border bg-card/90 text-foreground hover:bg-accent'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 shrink-0" />
              Saved ({favs.length})
            </button>
          </Tooltip>
          <Tooltip content="Jump to a random creator tool" side="bottom">
            <button
              type="button"
              onClick={openRandom}
              className="h-9 px-3 rounded-md border border-border bg-card/90 hover:bg-accent text-xs text-foreground inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
              Random Tool
            </button>
          </Tooltip>
        </div>
      </header>

      {/* Search + Clean Scrollable Category Underline Bar */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (audio, tags, revenue, ID...)"
            className="w-full h-9 pl-8.5 pr-3 rounded-md bg-card/90 border border-input text-xs text-foreground focus:outline-none focus:border-ring"
          />
        </div>

        <nav aria-label="Tool categories" className="border-b border-border flex items-center gap-1 overflow-x-auto no-scrollbar">
          {TOOL_CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`h-9 px-3 text-xs whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-foreground text-foreground font-medium'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tool Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/85 p-10 text-center text-xs text-muted-foreground">
          No tools match your search. Clear the filter to view all {TOOL_CATALOG.length} tools.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((tool) => {
            const isFav = favs.includes(tool.slug);
            const desktopOnlyCard = !isDesktop && tool.slug === 'youtube-media-toolkit';
            const inner = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center shrink-0">
                    <ToolIcon tool={tool} className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {desktopOnlyCard ? <DesktopBadge /> : <SourceBadge type={tool.sourceBadge} />}
                    <Tooltip content={isFav ? 'Remove bookmark' : 'Bookmark tool'} side="top">
                      <button
                        type="button"
                        aria-label={isFav ? `Unbookmark ${tool.name}` : `Bookmark ${tool.name}`}
                        onClick={(e) => toggleFav(tool.slug, e)}
                        className="w-6 h-6 shrink-0 rounded-sm hover:bg-accent flex items-center justify-center cursor-pointer"
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-foreground text-foreground' : 'text-muted-foreground'}`} />
                      </button>
                    </Tooltip>
                  </div>
                </div>

                <div className="space-y-1 flex-1">
                  <h2 className="text-sm font-semibold text-foreground group-hover:underline leading-snug">
                    {tool.name}
                  </h2>
                  <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
                    {tool.shortDesc}
                  </p>
                </div>
              </>
            );
            if (desktopOnlyCard) {
              const openCard = () =>
                openDesktopOnly(
                  tool.name,
                  'The Local Media Toolkit runs ffmpeg and yt-dlp locally on your PC so videos never get uploaded to a server. Install the free Windows Desktop App (3.3 MB) to unlock it.',
                );
              return (
                <div
                  key={tool.slug}
                  className="group relative rounded-xl border border-border bg-card/85 p-4 flex flex-col gap-3 opacity-60 hover:opacity-85 transition-opacity"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={openCard}
                      aria-label={`Open ${tool.name} info`}
                      className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <ToolIcon tool={tool} className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <DesktopBadge />
                      <Tooltip content={isFav ? 'Remove bookmark' : 'Bookmark tool'} side="top">
                        <button
                          type="button"
                          aria-label={isFav ? `Unbookmark ${tool.name}` : `Bookmark ${tool.name}`}
                          onClick={(e) => toggleFav(tool.slug, e)}
                          className="w-6 h-6 shrink-0 rounded-sm hover:bg-accent flex items-center justify-center cursor-pointer"
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-foreground text-foreground' : 'text-muted-foreground'}`} />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openCard}
                    className="space-y-1 flex-1 text-left cursor-pointer"
                  >
                    <h2 className="text-sm font-semibold text-foreground group-hover:underline leading-snug">
                      {tool.name}
                    </h2>
                    <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
                      {tool.shortDesc}
                    </p>
                  </button>
                </div>
              );
            }
            return (
              <Link
                key={tool.slug}
                to="/tools/$toolSlug"
                params={{ toolSlug: tool.slug }}
                className="group rounded-xl border border-border bg-card/86 hover:border-foreground/30 p-4 flex flex-col gap-3 transition-colors"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
