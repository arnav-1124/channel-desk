import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Calculator, Image as ImageIcon, ShieldCheck, Wrench } from 'lucide-react';
import { CalculatorsTab } from '@/features/tools/CalculatorsTab';
import { SafeZoneTab } from '@/features/tools/SafeZoneTab';
import { SeoPolicyTab } from '@/features/tools/SeoPolicyTab';
import { UtilitiesTab } from '@/features/tools/UtilitiesTab';

export const Route = createFileRoute('/tools')({
  component: ToolsPage,
});

const TABS = [
  { id: 'calculators', label: 'Calculators', icon: Calculator },
  { id: 'seo', label: 'SEO & Reports', icon: ShieldCheck },
  { id: 'utilities', label: 'Links & Sharing', icon: Wrench },
  { id: 'safezone', label: 'Image Resizer', icon: ImageIcon },
] as const;

type TabId = (typeof TABS)[number]['id'];

function ToolsPage() {
  const [tab, setTab] = useState<TabId>('calculators');

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Creator Tools</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Everyday YouTube helpers that work right on your computer — earnings estimates, video checklists, channel reports, shareable links, and image resizing.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10.5px] font-medium text-emerald-300">
          Works Offline
        </span>
      </header>

      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-white/[0.08] bg-surface p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === id
                ? 'bg-white/[0.12] text-white font-medium'
                : 'text-ink-muted hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'calculators' && <CalculatorsTab />}
      {tab === 'seo' && <SeoPolicyTab />}
      {tab === 'utilities' && <UtilitiesTab />}
      {tab === 'safezone' && <SafeZoneTab />}
    </div>
  );
}
