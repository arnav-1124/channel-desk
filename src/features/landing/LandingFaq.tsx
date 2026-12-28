import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Is ChannelDesk really 100% free with zero ads or login?',
    a: 'Yes. All 32 creator tools, the Dashboard, Content Board, Watchlist, Theme Studio, and the Windows Desktop App are completely free — zero accounts, zero paywalls, zero popups, and zero tracking cookies.',
  },
  {
    q: 'What is the difference between Desktop App and Web Only?',
    a: 'Web Only works instantly in your browser with all 32 tools, exports, and Chrome/Edge folder access. The Windows Desktop App adds live 2-way Google Drive sync, direct home-IP YouTube imports/checks, and local ffmpeg/yt-dlp media tools.',
  },
  {
    q: 'How does Google Drive or local folder storage work?',
    a: 'Your scripts, titles, descriptions, tags, notes, and cover images live as plain readable files inside one folder you pick (local PC, Google Drive, OneDrive, or Dropbox). You always own 100% of your data with zero cloud lock-in.',
  },
  {
    q: 'Why does Windows SmartScreen show a warning on first launch?',
    a: 'ChannelDesk is an independent open-source app without a paid EV code-signing certificate yet. On the first launch, click "More info → Run anyway". You can inspect every line of source code on GitHub.',
  },
  {
    q: 'Is it safe for my YouTube channel?',
    a: 'Yes. ChannelDesk never asks for your YouTube password, cookies, or OAuth tokens. It manages your local draft workspace and reads only public YouTube pages gently on demand.',
  },
  {
    q: 'How do I get future updates?',
    a: 'Open Folders → App Version & Updates inside ChannelDesk and click "Check for Updates". It scans GitHub Releases and only downloads or installs a newer version if you choose to.',
  },
];

export function LandingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-accent/35 transition-colors cursor-pointer"
            >
              <span className="text-sm font-medium text-foreground">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-foreground' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 sm:px-6 pb-5 text-[0.8125rem] text-muted-foreground leading-relaxed max-w-3xl">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
