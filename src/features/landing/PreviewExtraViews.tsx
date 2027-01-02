import { Check, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';

export type PreviewAccent = 'sharp' | 'balanced' | 'round';

export function PreviewAppearanceView({
  mode,
  onModeChange,
  radius,
  onRadiusChange,
}: {
  mode: 'dark' | 'light';
  onModeChange: (m: 'dark' | 'light') => void;
  radius: PreviewAccent;
  onRadiusChange: (r: PreviewAccent) => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div>
        <h3 className="text-base font-semibold text-foreground">Appearance (Preview Only)</h3>
        <p className="text-[0.6875rem] text-muted-foreground">
          Changes stay scoped strictly inside this preview frame and never alter the main page.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="font-medium text-foreground">Color Mode</div>
        <div className="inline-flex rounded-md border border-border bg-background p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => onModeChange('light')}
            className={`h-7 px-3 rounded-sm inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'light' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sun className="w-3.5 h-3.5 shrink-0" /> Light
          </button>
          <button
            type="button"
            onClick={() => onModeChange('dark')}
            className={`h-7 px-3 rounded-sm inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'dark' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Moon className="w-3.5 h-3.5 shrink-0" /> Dark
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="font-medium text-foreground">Corner Roundness</div>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['sharp', '0px Sharp'],
            ['balanced', '8px Balanced'],
            ['round', '14px Round'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onRadiusChange(id)}
              className={`h-8 px-2.5 rounded-md border text-[0.6875rem] cursor-pointer transition-colors ${
                radius === id
                  ? 'border-foreground bg-accent text-foreground font-medium'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-[0.65625rem] text-muted-foreground">
          The real app ships with 12 presets, custom typography sliders, and validated tweakcn CSS import.
        </p>
      </div>
    </div>
  );
}

export function PreviewPrivacyView() {
  const rows = [
    'All scripts, notes, tags, and covers live in your folder.',
    'Audio and image converters process files in temporary memory only.',
    'Zero logins, cookies, Google OAuth, or analytics trackers.',
    'Live YouTube lookups cache for 1 hour to minimize requests.',
  ];
  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">How It Works &amp; Privacy</h3>
          <p className="text-[0.6875rem] text-muted-foreground">
            Clear breakdown of what runs locally vs on demand.
          </p>
        </div>
        <span className="h-7 px-2.5 rounded-md border border-border bg-secondary text-[0.625rem] text-foreground inline-flex items-center gap-1.5 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Local-First
        </span>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-2.5">
        {rows.map((text) => (
          <div key={text} className="flex items-start gap-2 text-muted-foreground">
            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
            <span>{text}</span>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-secondary/40 p-3.5 flex items-center gap-2.5 text-muted-foreground">
        <Lock className="w-4 h-4 shrink-0 text-foreground" />
        <span>Zero paid cloud servers, zero watermarks, and zero hidden uploads.</span>
      </div>
    </div>
  );
}
