import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Calculator, Globe, Image as ImageIcon, ShieldCheck, Wrench } from 'lucide-react';
import { CalculatorsTab } from '@/features/tools/CalculatorsTab';
import { ResearchTab } from '@/features/tools/ResearchTab';
import { SafeZoneTab } from '@/features/tools/SafeZoneTab';
import { SeoPolicyTab } from '@/features/tools/SeoPolicyTab';
import { UtilitiesTab } from '@/features/tools/UtilitiesTab';

export const Route = createFileRoute('/tools')({
  component: ToolsPage,
});

const TABS = [
  { id: 'calculators', label: 'Calculators', icon: Calculator, color: 'text-emerald-500' },
  { id: 'seo', label: 'SEO & Reports', icon: ShieldCheck, color: 'text-sky-500' },
  { id: 'research', label: 'Public Research', icon: Globe, color: 'text-violet-500' },
  { id: 'utilities', label: 'Links & Sharing', icon: Wrench, color: 'text-amber-500' },
  { id: 'safezone', label: 'Image Resizer', icon: ImageIcon, color: 'text-rose-500' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function ToolsPage() {
  const [tab, setTab] = useState<TabId>('calculators');

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Creator Tools</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Everyday YouTube helpers that work right on your computer — earnings estimates, video checklists, channel reports, shareable links, and image resizing.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
          Works Offline
        </span>
      </header>

      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
        {TABS.map(({ id, label, icon: Icon, color }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`h-8 px-3 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === id
                ? 'bg-accent text-accent-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${color}`} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'calculators' && <CalculatorsTab />}
      {tab === 'seo' && <SeoPolicyTab />}
      {tab === 'research' && <ResearchTab />}
      {tab === 'utilities' && <UtilitiesTab />}
      {tab === 'safezone' && <SafeZoneTab />}
    </div>
  );
}
