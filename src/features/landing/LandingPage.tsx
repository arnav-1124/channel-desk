import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Download,
  Eye,
  Film,
  FolderSync,
  Globe,
  Palette,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useRevealOnView } from '@/hooks/useRevealOnView';
import { getAppVersion } from '@/lib/appUpdater';
import { TOOL_CATALOG } from '@/lib/toolCatalog';
import { LandingFaq } from './LandingFaq';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';
import { LandingUniverse } from './LandingUniverse';
import { LiveAppPreview } from './LiveAppPreview';

const RELEASE_URL = 'https://github.com/arnav-1124/channel-desk/releases/latest';

function getPillars(toolCount: number) {
  return [
    {
      icon: FolderSync,
      title: 'Plain Files on Any Drive',
      desc: 'Scripts, titles, tags, notes, and cover images sit in regular folders on your PC, Google Drive, OneDrive, or Dropbox.',
    },
    {
      icon: Wrench,
      title: `${toolCount} Fast Creator Tools`,
      desc: 'Batch audio and image converters, Tag Extractor, Revenue & RPM, Watch Time, Title Analyzer, QR codes, and Chapters.',
    },
    {
      icon: Eye,
      title: 'Separate Watchlist',
      desc: 'Track competitor channels apart from your own metrics and surface videos outperforming their median views.',
    },
    {
      icon: Film,
      title: 'Local Media Toolkit',
      desc: 'Run ffmpeg and yt-dlp privately on your own computer to grab frames, convert clips, and download SRT subtitles.',
    },
    {
      icon: Palette,
      title: 'Theme Studio',
      desc: '12 flat presets, custom saved themes, font/size/radius sliders, dark/light toggle, and validated tweakcn CSS import.',
    },
    {
      icon: ShieldCheck,
      title: 'Open Data Sources',
      desc: 'No login, no cookies, no hidden trackers. Every tool explains where its numbers come from and what it cannot prove.',
    },
  ];
}

function RevealSection({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { ref, visible } = useRevealOnView<HTMLElement>(0.08);
  return (
    <section
      ref={ref}
      id={id}
      className={`cd-reveal ${visible ? 'is-visible' : ''} ${className ?? ''}`}
    >
      {children}
    </section>
  );
}

export function LandingPage() {
  const version = getAppVersion();
  const toolCount = TOOL_CATALOG.length;
  const pillars = getPillars(toolCount);

  return (
    <div className="relative min-h-full w-full text-foreground">
      <LandingUniverse />
      <div className="relative z-10">
      <LandingHeader />

      {/* Hero Section Floating Above the Scroll-Linked Landing Universe */}
      <section className="relative overflow-x-clip">
        <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-12 text-center space-y-6">
          <div className="cd-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border bg-card/90 text-[0.6875rem] font-mono text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>v{version} · Windows &amp; Web · Free</span>
          </div>

          <h1 className="cd-fade-up-d1 text-[2.2rem] sm:text-[3.5rem] lg:text-[4.1rem] font-semibold tracking-[-0.04em] leading-[1.06] text-foreground max-w-4xl mx-auto">
            Local YouTube studio.
            <span className="block text-muted-foreground">Zero cloud lock-in.</span>
          </h1>

          <p className="cd-fade-up-d2 text-[0.9375rem] sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Plan uploads, track competitor channels, and run {toolCount} ad-free creator tools stored directly in files you control.
          </p>

          {/* Two Equal-Height Primary Actions */}
          <div className="cd-fade-up-d3 pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-lg mx-auto">
            <a
              href={RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto sm:flex-1 h-14 px-5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5 active:scale-[0.985] shadow-lg"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="flex flex-col items-start leading-tight">
                <span>Download Desktop</span>
                <span className="text-[0.625rem] font-normal opacity-75">Windows · 3.3 MB</span>
              </span>
            </a>

            <Link
              to="/dashboard"
              className="w-full sm:w-auto sm:flex-1 h-14 px-5 rounded-xl border border-border bg-card/92 hover:bg-accent text-foreground font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5 active:scale-[0.985]"
            >
              <Globe className="w-4 h-4 shrink-0 text-muted-foreground" />
              <span className="flex flex-col items-start leading-tight">
                <span>Open Web App</span>
                <span className="text-[0.625rem] font-normal text-muted-foreground">Instant · No install</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0 ml-0.5 text-muted-foreground" />
            </Link>
          </div>

          {/* Concise Mode Split Note */}
          <div className="cd-fade-up-d3 max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-1">
            <div className="rounded-xl border border-border bg-card/90 px-4 py-3 text-xs space-y-1">
              <div className="font-semibold text-foreground">Desktop App</div>
              <p className="text-muted-foreground leading-relaxed">
                Two-way Google Drive sync, home-IP YouTube checks, and local ffmpeg/yt-dlp tools.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card/90 px-4 py-3 text-xs space-y-1">
              <div className="font-semibold text-foreground">Web Only</div>
              <p className="text-muted-foreground leading-relaxed">
                All {toolCount} tools, batch audio/image converters, exports, and instant browser access.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-7 gap-y-1.5 text-[0.6875rem] font-mono text-muted-foreground">
            <span><strong className="text-foreground">{toolCount}</strong> Tools</span>
            <span><strong className="text-foreground">3.3 MB</strong> Installer</span>
            <span><strong className="text-foreground">0</strong> Ads</span>
            <span><strong className="text-foreground">1h</strong> Local Cache</span>
          </div>
        </div>
      </section>

      {/* Interactive Isolated App Preview */}
      <RevealSection id="preview" className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-5">
        <div className="text-center space-y-1">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">Interactive workspace preview</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Switch tabs, test the Kanban stages, slide RPM math, or toggle the preview&apos;s own dark/light mode independently.
          </p>
        </div>
        <LiveAppPreview />
      </RevealSection>

      {/* Feature Grid */}
      <RevealSection id="features" className="max-w-6xl mx-auto px-5 sm:px-8 py-14 space-y-7 border-t border-border/80">
        <div className="max-w-xl space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Everything stays simple and fast.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            No subscriptions, no login walls, and no extra clutter between your draft and YouTube Studio.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="rounded-xl border border-border bg-card/90 p-5 space-y-2.5 hover:border-foreground/25 transition-colors"
              >
                <div className="w-8 h-8 shrink-0 rounded-lg border border-border bg-background flex items-center justify-center">
                  <Icon className="w-4 h-4 text-foreground shrink-0" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">{p.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Link
            to="/tools"
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            Browse {toolCount} Tools <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
          <Link
            to="/transparency"
            className="h-9 px-4 rounded-lg border border-border bg-card/85 hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5"
          >
            Privacy &amp; Data Sources
          </Link>
        </div>
      </RevealSection>

      {/* FAQ Section */}
      <RevealSection id="faq" className="max-w-4xl mx-auto px-5 sm:px-8 py-14 space-y-5 border-t border-border/80">
        <div className="space-y-1 text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Questions &amp; answers</h2>
        </div>
        <LandingFaq />
      </RevealSection>

      <LandingFooter />
      </div>
    </div>
  );
}
