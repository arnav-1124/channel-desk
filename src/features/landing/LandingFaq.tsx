import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { TOOL_CATALOG } from '@/lib/toolCatalog';

const TOOL_COUNT = TOOL_CATALOG.length;

const FAQS: Array<{ num: string; q: string; a: string }> = [
  {
    num: '01',
    q: 'Is ChannelDesk completely free with no login or ads?',
    a: `Yes. All ${TOOL_COUNT} creator tools, the Dashboard, Content Board, Watchlist, Theme Studio, and Windows Desktop App are free with zero accounts, paywalls, or tracking cookies.`,
  },
  {
    num: '02',
    q: 'What is the difference between Desktop App and Web Only?',
    a: `Web Only opens immediately in any browser with all ${TOOL_COUNT} tools, format converters, and exports. The Windows Desktop App adds live two-way Google Drive sync, direct home-IP YouTube imports, and local ffmpeg/yt-dlp tools.`,
  },
  {
    num: '03',
    q: 'How are my channel files and scripts stored?',
    a: 'Everything lives as plain readable files inside one folder you pick (local drive, Google Drive, OneDrive, or Dropbox). Media converters keep files strictly in temporary memory and clear them when you close the tab.',
  },
  {
    num: '04',
    q: 'Does it add watermarks or tracking tags to converted audio or images?',
    a: 'No. Audio conversions strip metadata tags and encoder info, and image conversions strip EXIF and GPS data automatically.',
  },
  {
    num: '05',
    q: 'Why does Windows SmartScreen warn on first launch?',
    a: 'ChannelDesk is open-source without a paid EV code-signing certificate yet. Click More info, then Run anyway on first launch. Full source code is public on GitHub.',
  },
  {
    num: '06',
    q: 'How do updates work on Desktop?',
    a: 'Open Folders, go to App Version & Updates, and click Check for Updates. It scans GitHub Releases and installs only after you confirm.',
  },
];

export function LandingFaq() {
  const [openSet, setOpenSet] = useState<Set<string>>(() => new Set(['01']));

  const toggle = (num: string) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const allOpen = openSet.size === FAQS.length;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpenSet(allOpen ? new Set() : new Set(FAQS.map((f) => f.num)))}
          className="h-8 px-3 rounded-md border border-border bg-card/85 hover:bg-accent text-[0.6875rem] font-medium text-foreground cursor-pointer transition-colors"
        >
          {allOpen ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-card/94 divide-y divide-border overflow-hidden">
        {FAQS.map((item) => {
          const isOpen = openSet.has(item.num);
          return (
            <div key={item.num}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(item.num)}
                className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-accent/40 transition-colors cursor-pointer"
              >
                <span className="flex items-baseline gap-3.5 min-w-0">
                  <span className="font-mono text-[0.6875rem] text-muted-foreground shrink-0">{item.num}</span>
                  <span className="text-sm font-medium text-foreground">{item.q}</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-foreground' : ''
                  }`}
                />
              </button>
              <div className="cd-accordion" data-open={isOpen ? 'true' : 'false'}>
                <div>
                  <p className="px-5 sm:px-6 pb-5 pl-12 sm:pl-14 text-[0.8125rem] text-muted-foreground leading-relaxed max-w-3xl">
                    {item.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
