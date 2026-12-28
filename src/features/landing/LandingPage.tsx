import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Code2,
  Download,
  Eye,
  Film,
  FolderSync,
  Globe,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Wrench,
} from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { getAppVersion } from '@/lib/appUpdater';
import { HeroBackdrop } from './HeroBackdrop';
import { LandingFaq } from './LandingFaq';
import { LiveAppPreview } from './LiveAppPreview';

const RELEASE_URL = 'https://github.com/arnav-1124/channel-desk/releases/latest';
const REPO_URL = 'https://github.com/arnav-1124/channel-desk';

const PILLARS = [
  {
    icon: FolderSync,
    title: 'Your Files, Any Drive',
    desc: 'Every video, script, tag, and cover image lives as plain readable files on your PC, Google Drive, OneDrive, or Dropbox.',
  },
  {
    icon: Wrench,
    title: '32 Zero-Ad Creator Tools',
    desc: 'Tag Extractor, Revenue & RPM, Watch Time, Title Analyzer, A/B Thumbnail Compare, QR Codes, Chapters Formatter & more.',
  },
  {
    icon: Eye,
    title: 'Watchlist & Outlier Finder',
    desc: 'Track competitor channels separately from your own stats and spot videos hitting 2×, 3×, or 5× their channel median.',
  },
  {
    icon: Film,
    title: 'Local ffmpeg & yt-dlp Kit',
    desc: 'Extract HD frames, convert videos to MP3/WAV/GIF, clip MP4s, and download SRT subtitles privately on your own PC.',
  },
  {
    icon: Palette,
    title: 'Full Theme Studio',
    desc: '12 flat built-in presets, custom saved presets, typography & radius sliders, Dark/Light toggle, and tweakcn CSS import.',
  },
  {
    icon: ShieldCheck,
    title: 'Radical Transparency',
    desc: 'Zero logins, zero cookies, zero hidden analytics. Every single tool labels its exact data source and known limits.',
  },
];

export function LandingPage() {
  const { mode, toggleMode } = useTheme();
  const version = getAppVersion();

  return (
    <div className="min-h-full w-full bg-background text-foreground">
      {/* Minimal Sticky Top Navigation */}
      <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-7 h-7 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-extrabold flex items-center justify-center shrink-0">
                CD
              </div>
              <span className="text-sm font-semibold tracking-tight text-foreground">ChannelDesk</span>
            </Link>

            <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-5 text-xs text-muted-foreground">
              <a href="#preview" className="hover:text-foreground transition-colors">Preview</a>
              <a href="#features" className="hover:text-foreground transition-colors">Features</a>
              <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
              <Link to="/tools" className="hover:text-foreground transition-colors">32 Tools</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMode}
              aria-label={mode === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
              className="w-8 h-8 shrink-0 rounded-md border border-border bg-card hover:bg-accent flex items-center justify-center cursor-pointer transition-colors"
            >
              {mode === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-foreground" />}
            </button>
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground items-center gap-1 transition-colors"
            >
              Web App
            </Link>
            <a
              href={RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section with Exclusive Animated Architectural Backdrop */}
      <section className="relative overflow-x-clip border-b border-border/60">
        <HeroBackdrop />
        <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-14 text-center space-y-7">
          <div className="cd-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border bg-card/90 text-[0.6875rem] font-mono text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>v{version} · Windows &amp; Web · Free Forever</span>
          </div>

          <h1 className="cd-fade-up-d1 text-[2.25rem] sm:text-[3.5rem] lg:text-[4.25rem] font-semibold tracking-[-0.04em] leading-[1.05] text-foreground max-w-4xl mx-auto">
            Your YouTube studio,
            <span className="block text-muted-foreground">without the cloud bloat.</span>
          </h1>

          <p className="cd-fade-up-d2 text-[0.9375rem] sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Manage multiple channels, benchmark competitors in a Watchlist, plan uploads on a Kanban board, and run 32 fast creator tools — all stored as plain files you own.
          </p>

          {/* Two Prominent Primary Actions */}
          <div className="cd-fade-up-d3 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 max-w-xl mx-auto">
            <a
              href={RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-h-14 py-2.5 px-6 rounded-xl bg-primary text-primary-foreground hover:opacity-90 font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5 shadow-lg"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="flex flex-col items-start leading-tight gap-0.5">
                <span>Download Desktop App</span>
                <span className="text-[0.65625rem] font-normal opacity-75">Windows .exe / .msi · 3.3 MB</span>
              </span>
            </a>

            <Link
              to="/dashboard"
              className="flex-1 min-h-14 py-2.5 px-6 rounded-xl border border-border bg-card/90 hover:bg-accent text-foreground font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5"
            >
              <Globe className="w-4 h-4 shrink-0 text-muted-foreground" />
              <span className="flex flex-col items-start leading-tight gap-0.5">
                <span>Continue to Web Only</span>
                <span className="text-[0.65625rem] font-normal text-muted-foreground">Instant · Zero Install</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0 ml-1" />
            </Link>
          </div>

          {/* Crisp Explanation Strip Right Beneath Buttons */}
          <div className="cd-fade-up-d3 max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
            <div className="rounded-xl border border-border bg-card/90 px-4 py-3 text-xs space-y-1">
              <div className="font-semibold text-foreground">Recommended: Desktop App</div>
              <p className="text-muted-foreground leading-relaxed">
                Live 2-way Google Drive sync, direct home-IP YouTube imports &amp; monetization checks, plus local <code className="font-mono text-foreground whitespace-nowrap">ffmpeg</code> / <code className="font-mono text-foreground whitespace-nowrap">yt-dlp</code> media tools.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card/90 px-4 py-3 text-xs space-y-1">
              <div className="font-semibold text-foreground">Quick Access: Web Only</div>
              <p className="text-muted-foreground leading-relaxed">
                Open instantly in any browser with all 32 creator tools, Notion/CSV/Excel/PDF exports, and Chrome/Edge folder editing — no login required.
              </p>
            </div>
          </div>

          {/* Minimal Proof / Specs Bar */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[0.6875rem] font-mono text-muted-foreground">
            <span><strong className="text-foreground">32</strong> Creator Tools</span>
            <span><strong className="text-foreground">3.3 MB</strong> Installer</span>
            <span><strong className="text-foreground">0</strong> Ads &amp; Trackers</span>
            <span><strong className="text-foreground">100%</strong> Local-First</span>
          </div>
        </div>
      </section>

      {/* Interactive Live Preview Section */}
      <section id="preview" className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-5">
        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">Try the workspace right here</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Click through the sidebar tabs, filter outlier videos, move Kanban cards, or slide the RPM estimator — live with sample data.
          </p>
        </div>
        <LiveAppPreview />
      </section>

      {/* Minimalist Slate Feature Bento */}
      <section id="features" className="max-w-6xl mx-auto px-5 sm:px-8 py-14 space-y-8 border-t border-border">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Built for serious creators.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            No subscriptions, no bloated cloud dashboards, and no ads interrupting your workflow. Just fast, honest software.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="rounded-xl border border-border bg-card p-5 space-y-2.5">
                <div className="w-8 h-8 shrink-0 rounded-lg border border-border bg-background flex items-center justify-center">
                  <Icon className="w-4 h-4 text-foreground" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">{p.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/tools"
            className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            Browse All 32 Free Tools <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/transparency"
            className="h-9 px-4 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5"
          >
            Read Privacy &amp; Transparency Note
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-5 sm:px-8 py-14 space-y-6 border-t border-border">
        <div className="space-y-1.5 text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Frequently asked questions</h2>
          <p className="text-sm text-muted-foreground">Plain-English answers before you download.</p>
        </div>
        <LandingFaq />
      </section>

      {/* Clean Modern Footer */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 shrink-0 rounded-md bg-primary text-primary-foreground text-[0.625rem] font-extrabold flex items-center justify-center">
                CD
              </div>
              <span className="font-semibold text-foreground text-sm">ChannelDesk</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Free, local-first YouTube channel workspace &amp; 32 creator tools. Zero ads, zero lock-in.
            </p>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border border-border bg-background font-mono text-[0.625rem] text-muted-foreground">
              v{version}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-foreground">Product</div>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/dashboard" className="hover:text-foreground">Open Web App</Link></li>
              <li><a href={RELEASE_URL} target="_blank" rel="noreferrer" className="hover:text-foreground">Download Desktop</a></li>
              <li><Link to="/content" className="hover:text-foreground">Content Board</Link></li>
              <li><Link to="/channels" className="hover:text-foreground">Channels &amp; Watchlist</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-foreground">Popular Tools</div>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-tag-extractor' }} className="hover:text-foreground">Tag Extractor</Link></li>
              <li><Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-monetization-checker' }} className="hover:text-foreground">Monetization Checker</Link></li>
              <li><Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-revenue-calculator' }} className="hover:text-foreground">Revenue Calculator</Link></li>
              <li><Link to="/tools/$toolSlug" params={{ toolSlug: 'youtube-thumbnail-compare' }} className="hover:text-foreground">Thumbnail A/B Compare</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-foreground">Resources</div>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/transparency" className="hover:text-foreground">How It Works &amp; Privacy</Link></li>
              <li><Link to="/theme" className="hover:text-foreground">Theme Studio</Link></li>
              <li><Link to="/settings" className="hover:text-foreground">Folders &amp; Updates</Link></li>
              <li>
                <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-foreground inline-flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" /> GitHub Source
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
            <span>© {new Date().getFullYear()} ChannelDesk. Built for creators.</span>
            <span>Not affiliated with YouTube or Google.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
