import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Download, Globe } from 'lucide-react';
import { getAppVersion } from '@/lib/appUpdater';
import { TOOL_CATALOG } from '@/lib/toolCatalog';

const RELEASE_URL = 'https://github.com/arnav-1124/channel-desk/releases/latest';
const REPO_URL = 'https://github.com/arnav-1124/channel-desk';

export function LandingFooter() {
  const version = getAppVersion();
  const toolCount = TOOL_CATALOG.length;

  return (
    <footer className="relative z-20 w-full mt-10 border-t border-border bg-card/95 overflow-hidden">
      {/* Traveling hairline beam across the full-width top border */}
      <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 right-0 h-px overflow-hidden z-20">
        <div className="w-56 h-full bg-foreground/75 cd-beam-scan" />
      </div>

      {/* Animated orbital dome + beacon wave strictly inside the footer */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 460"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-60 dark:opacity-50"
      >
        <g className="lu-footer-spin cd-desktop-anim" style={{ transformOrigin: '1220px 130px' }}>
          <circle cx="1220" cy="130" r="185" fill="none" stroke="var(--border)" strokeWidth="1" strokeDasharray="4 10" />
          <circle cx="1405" cy="130" r="3.5" fill="var(--foreground)" opacity="0.65" />
        </g>
        <circle cx="1220" cy="130" r="280" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.62" />
        <circle
          cx="180"
          cy="430"
          r="190"
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="1"
          className="lu-footer-wave cd-desktop-anim"
          style={{ transformOrigin: '180px 430px' }}
        />
      </svg>

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-2 space-y-10">
        {/* Asymmetric Editorial Top Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 items-start">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-border bg-background/85 font-mono text-[0.65625rem] text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span>v{version} · Local-First · Open Source</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground max-w-md leading-tight">
              Keep your channel data in files you actually own.
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={RELEASE_URL}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity active:scale-[0.985]"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                Download Windows
              </a>
              <Link
                to="/dashboard"
                className="h-9 px-4 rounded-lg border border-border bg-background/85 hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors active:scale-[0.985]"
              >
                <Globe className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                Launch Web App
              </Link>
            </div>
          </div>

          {/* Hairline Index Directory */}
          <div className="divide-y divide-border border-t border-b border-border text-xs">
            <div className="py-3.5 grid grid-cols-[108px_1fr] gap-4 items-baseline">
              <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-muted-foreground">Workspace</span>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-foreground">
                <Link to="/dashboard" className="hover:underline">Dashboard</Link>
                <Link to="/content" className="hover:underline">Content Board</Link>
                <Link to="/channels" className="hover:underline">Watchlist</Link>
                <Link to="/settings" className="hover:underline">Folders</Link>
              </div>
            </div>

            <div className="py-3.5 grid grid-cols-[108px_1fr] gap-4 items-baseline">
              <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-muted-foreground">Tools ({toolCount})</span>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-foreground">
                <Link to="/tools" className="hover:underline">Directory</Link>
                <Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-audio-converter' }} className="hover:underline">Audio Converter</Link>
                <Link to="/tools/$toolSlug" params={{ toolSlug: 'image-format-converter' }} className="hover:underline">Image Converter</Link>
                <Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-monetization-checker' }} className="hover:underline">Monetization</Link>
              </div>
            </div>

            <div className="py-3.5 grid grid-cols-[108px_1fr] gap-4 items-baseline">
              <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-muted-foreground">Project</span>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-foreground">
                <Link to="/theme" className="hover:underline">Theme Studio</Link>
                <Link to="/transparency" className="hover:underline">Privacy &amp; Sources</Link>
                <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center gap-0.5">
                  GitHub <ArrowUpRight className="w-3 h-3 shrink-0 text-muted-foreground" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Colophon Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] font-mono text-muted-foreground border-t border-border/60 pt-4">
          <span>© {new Date().getFullYear()} ChannelDesk</span>
          <span>No ads · No logins · Not affiliated with YouTube or Google</span>
        </div>
      </div>

      {/* Full-width Architectural Outlined Wordmark with Animated Blueprint Stroke Trace */}
      <div aria-hidden="true" className="relative z-10 w-full px-3 sm:px-6 pb-3 select-none pointer-events-none">
        <svg viewBox="0 0 1200 156" preserveAspectRatio="xMidYMid meet" className="w-full h-auto block">
          {/* Drafting hairline frame ticks */}
          <line x1="18" y1="16" x2="1182" y2="16" stroke="var(--border)" strokeWidth="0.75" opacity="0.55" />
          <line x1="18" y1="142" x2="1182" y2="142" stroke="var(--border)" strokeWidth="0.75" opacity="0.55" />
          <line x1="18" y1="12" x2="18" y2="22" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.5" />
          <line x1="1182" y1="12" x2="1182" y2="22" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.5" />
          <line x1="18" y1="136" x2="18" y2="146" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.5" />
          <line x1="1182" y1="136" x2="1182" y2="146" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.5" />

          {/* Subtle solid backing + static hollow wireframe */}
          <text
            x="600"
            y="124"
            textAnchor="middle"
            fontSize="132"
            fontWeight="800"
            letterSpacing="0.04em"
            fill="var(--foreground)"
            fillOpacity="0.035"
            stroke="var(--border)"
            strokeWidth="1.25"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            CHANNELDESK
          </text>

          {/* Animated laser stroke pulse gliding cleanly around letter outlines */}
          <text
            x="600"
            y="124"
            textAnchor="middle"
            fontSize="132"
            fontWeight="800"
            letterSpacing="0.04em"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1.5"
            opacity="0.62"
            className="lu-wordmark-trace cd-desktop-anim"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            CHANNELDESK
          </text>
        </svg>
      </div>
    </footer>
  );
}
