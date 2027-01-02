import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Download, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { TOOL_CATALOG } from '@/lib/toolCatalog';

const RELEASE_URL = 'https://github.com/arnav-1124/channel-desk/releases/latest';

export function LandingHeader() {
  const { mode, toggleMode } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const toolCount = TOOL_CATALOG.length;

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
      <div className="max-w-6xl mx-auto h-13 px-2 rounded-xl border border-border bg-card/95 shadow-lg flex items-center justify-between gap-2">
        {/* Left: Brand Identity + Precision Rail Navigation */}
        <div className="flex items-center gap-1 min-w-0">
          <Link
            to="/"
            className="h-9 px-2.5 rounded-lg inline-flex items-center gap-2 text-foreground hover:bg-accent transition-colors shrink-0"
          >
            <span className="w-6 h-6 shrink-0 rounded-md bg-primary text-primary-foreground text-[0.625rem] font-extrabold inline-flex items-center justify-center">
              CD
            </span>
            <span className="text-[0.8125rem] font-semibold tracking-tight">ChannelDesk</span>
          </Link>

          <span aria-hidden="true" className="hidden md:block h-5 w-px bg-border mx-1.5 shrink-0" />

          <nav aria-label="Primary" className="hidden md:flex items-center gap-0.5 text-xs">
            <a
              href="#preview"
              className="h-9 px-3 rounded-lg inline-flex items-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              Preview
            </a>
            <a
              href="#features"
              className="h-9 px-3 rounded-lg inline-flex items-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              Features
            </a>
            <a
              href="#faq"
              className="h-9 px-3 rounded-lg inline-flex items-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              FAQ
            </a>
            <Link
              to="/tools"
              className="h-9 px-3 rounded-lg inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <span>Tools</span>
              <span className="font-mono text-[0.625rem] text-muted-foreground">{toolCount}</span>
            </Link>
          </nav>
        </div>

        {/* Right: Uniform h-9 Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleMode}
            aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-9 h-9 shrink-0 rounded-lg border border-border bg-background hover:bg-accent text-foreground inline-flex items-center justify-center cursor-pointer transition-colors active:scale-[0.98]"
          >
            {mode === 'dark' ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
          </button>

          <Link
            to="/dashboard"
            className="hidden sm:inline-flex h-9 px-3.5 rounded-lg border border-border bg-background hover:bg-accent text-xs font-medium text-foreground items-center whitespace-nowrap transition-colors active:scale-[0.98]"
          >
            Web App
          </Link>

          <a
            href={RELEASE_URL}
            target="_blank"
            rel="noreferrer"
            className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity active:scale-[0.98]"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download</span>
          </a>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden w-9 h-9 shrink-0 rounded-lg border border-border bg-background hover:bg-accent text-foreground inline-flex items-center justify-center cursor-pointer"
          >
            {menuOpen ? <X className="w-4 h-4 shrink-0" /> : <Menu className="w-4 h-4 shrink-0" />}
          </button>
        </div>
      </div>

      {/* Compact Mobile Dropdown */}
      {menuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden max-w-6xl mx-auto mt-2 p-2 rounded-xl border border-border bg-card/98 shadow-xl flex flex-col gap-1 text-xs"
        >
          {[
            { href: '#preview', label: 'Preview' },
            { href: '#features', label: 'Features' },
            { href: '#faq', label: 'FAQ' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="h-9 px-3 rounded-lg flex items-center text-foreground hover:bg-accent"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/tools"
            onClick={() => setMenuOpen(false)}
            className="h-9 px-3 rounded-lg flex items-center justify-between text-foreground hover:bg-accent"
          >
            <span>All Tools</span>
            <span className="font-mono text-[0.65625rem] text-muted-foreground">{toolCount}</span>
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="h-9 px-3 rounded-lg border border-border bg-background flex items-center justify-center font-medium text-foreground"
          >
            Open Web App
          </Link>
        </nav>
      )}
    </header>
  );
}
