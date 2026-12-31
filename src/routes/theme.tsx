import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip as RTooltip, XAxis } from 'recharts';
import { useTheme } from '@/app/ThemeContext';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { Select } from '@/components/ui/Select';
import { TypographyControls } from '@/features/theme/TypographyControls';
import {
  exportThemeAsCss,
  validateTweakcnCss,
  type ColorTokenKey,
} from '@/lib/themeEngine';

export const Route = createFileRoute('/theme')({
  component: ThemeStudioPage,
});

const EDITABLE_SWATCHES: Array<{ key: ColorTokenKey; label: string }> = [
  { key: 'background', label: 'Page Background' },
  { key: 'foreground', label: 'Main Text' },
  { key: 'card', label: 'Card Surface' },
  { key: 'border', label: 'Borders & Lines' },
  { key: 'primary', label: 'Primary Button' },
  { key: 'primary-foreground', label: 'Primary Button Text' },
  { key: 'secondary', label: 'Secondary Surface' },
  { key: 'muted-foreground', label: 'Subtle Text' },
  { key: 'chart-1', label: 'Chart Color 1' },
  { key: 'chart-2', label: 'Chart Color 2' },
  { key: 'chart-3', label: 'Chart Color 3' },
  { key: 'chart-4', label: 'Chart Color 4' },
  { key: 'chart-5', label: 'Chart Color 5' },
  { key: 'sidebar', label: 'Sidebar Surface' },
];

const PREVIEW_DATA = [
  { name: 'Mon', v: 18 },
  { name: 'Tue', v: 26 },
  { name: 'Wed', v: 22 },
  { name: 'Thu', v: 34 },
  { name: 'Fri', v: 29 },
  { name: 'Sat', v: 42 },
];

function toHexFallback(val: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : '#52525b';
}

function ThemeStudioPage() {
  const {
    mode,
    presetId,
    activeTokens,
    lightTokens,
    darkTokens,
    allPresets,
    setMode,
    selectPreset,
    saveCustomPreset,
    deleteCustomPreset,
    updateToken,
    applyImportedTokens,
    resetTheme,
  } = useTheme();
  const { notify } = useWorkspace();

  const [cssDraft, setCssDraft] = useState('');
  const [importTarget, setImportTarget] = useState<'active' | 'dark' | 'light'>('active');
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');

  const activePreset = allPresets.find((p) => p.id === presetId);

  const presetOptions = useMemo(
    () =>
      allPresets.map((p) => {
        const pal = mode === 'dark' ? p.dark : p.light;
        return {
          value: p.id,
          label: p.name,
          render: (
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-0.5 shrink-0">
                {[pal.background, pal.primary, pal['chart-1'], pal['chart-2']].map((c, i) => (
                  <span
                    key={i}
                    className="w-3 h-3 rounded-sm border border-border"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </span>
              <span className="truncate">{p.name}</span>
            </span>
          ),
        };
      }),
    [allPresets, mode],
  );

  const validation = useMemo(() => {
    if (!cssDraft.trim()) return null;
    const preferred = importTarget === 'active' ? mode : importTarget;
    return validateTweakcnCss(cssDraft, preferred);
  }, [cssDraft, importTarget, mode]);

  const handleApplyImport = () => {
    if (!validation || !validation.valid) return;
    const targetMode =
      importTarget === 'active'
        ? validation.modeDetected === 'single'
          ? mode
          : validation.modeDetected
        : importTarget;
    applyImportedTokens(validation.parsed, targetMode);
    notify(`Applied ${validation.acceptedCount} validated tokens (${targetMode} mode)`);
  };

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(exportThemeAsCss(lightTokens, darkTokens));
      notify('Copied theme CSS (compatible with tweakcn & shadcn)');
    } catch {
      notify('Could not copy theme CSS');
    }
  };

  const handleSavePreset = () => {
    const saved = saveCustomPreset(presetName);
    if (!saved) return;
    notify(`Saved preset "${saved.name}"`);
    setPresetName('');
    setSaveOpen(false);
  };

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Appearance &amp; Theme Studio</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Switch presets, tune colors, fonts, text size, spacing &amp; corner roundness live — or paste validated CSS from <strong className="text-foreground">tweakcn.com</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`h-7 px-2.5 rounded-sm text-xs inline-flex items-center gap-1.5 cursor-pointer ${mode === 'light' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Sun className={`w-3.5 h-3.5 ${mode === 'light' ? '' : 'text-amber-500'}`} /> Light
            </button>
            <button
              type="button"
              onClick={() => setMode('dark')}
              className={`h-7 px-2.5 rounded-sm text-xs inline-flex items-center gap-1.5 cursor-pointer ${mode === 'dark' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Moon className={`w-3.5 h-3.5 ${mode === 'dark' ? '' : 'text-indigo-400'}`} /> Dark
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              resetTheme();
              notify('Reset to Monochrome theme');
            }}
            className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-500" /> Reset
          </button>
          <button
            type="button"
            onClick={() => void handleCopyCss()}
            className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Theme CSS
          </button>
        </div>
      </header>

      {/* Preset Dropdown (Palette Swatches + Name ONLY) + Save Custom Preset */}
      <section className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-muted-foreground shrink-0">Theme Preset</span>
        <div className="min-w-[230px] flex-1 max-w-xs">
          <Select
            ariaLabel="Select theme preset"
            value={allPresets.some((p) => p.id === presetId) ? presetId : ''}
            placeholder="Custom (unsaved edits)"
            onValueChange={(id) => {
              selectPreset(id);
              const picked = allPresets.find((p) => p.id === id);
              if (picked) notify(`Switched theme to ${picked.name}`);
            }}
            options={presetOptions}
            className="w-full"
          />
        </div>
        <button
          type="button"
          onClick={() => setSaveOpen(true)}
          className="h-8 px-3 rounded-md border border-border bg-background hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500" /> Save Preset
        </button>
        {activePreset?.custom && (
          <IconButton
            tooltip={`Delete custom preset "${activePreset.name}"`}
            onClick={() => {
              deleteCustomPreset(activePreset.id);
              notify(`Deleted preset "${activePreset.name}"`);
            }}
            className="h-8 w-8 shrink-0 border border-border bg-background text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </IconButton>
        )}
        <span className="text-[0.6875rem] text-muted-foreground ml-auto tabular-nums">
          {allPresets.length} presets available
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        {/* Left: Typography, Spacing & Color Tokens */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-5 text-xs">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Typography, Roundness &amp; Spacing</h2>
            <p className="text-[0.6875rem] text-muted-foreground mt-0.5">Changes apply across the whole app immediately.</p>
          </div>
          <TypographyControls tokens={activeTokens} onUpdate={updateToken} />

          <div className="border-t border-border pt-4 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Colors ({mode === 'dark' ? 'Dark' : 'Light'} Mode)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EDITABLE_SWATCHES.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2.5 rounded-md border border-border bg-background px-2.5 py-2">
                  <input
                    type="color"
                    aria-label={`${label} color picker`}
                    value={toHexFallback(activeTokens[key])}
                    onChange={(e) => updateToken(key, e.target.value)}
                    className="w-7 h-7 rounded-sm border border-border bg-transparent p-0 cursor-pointer shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.6875rem] font-medium text-foreground truncate">{label}</div>
                    <input
                      value={activeTokens[key]}
                      onChange={(e) => updateToken(key, e.target.value)}
                      aria-label={`${label} color value`}
                      className="w-full bg-transparent font-mono text-[0.65625rem] text-muted-foreground focus:text-foreground focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Live Mini Preview */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs h-fit">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Live Component Preview</h2>
            <p className="text-[0.6875rem] text-muted-foreground">Shows buttons, forms, fonts, spacing &amp; flat charts live.</p>
          </div>

          <div className="rounded-lg border border-border bg-background p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[0.65625rem] uppercase tracking-wider text-muted-foreground">Channel Output</div>
                <div className="text-2xl font-bold text-foreground tabular-nums">42 Uploads</div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[0.65625rem] font-medium text-foreground">
                On Track
              </span>
            </div>

            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PREVIEW_DATA}>
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                  <RTooltip
                    cursor={{ fill: 'var(--accent)', opacity: 0.45 }}
                    contentStyle={{
                      background: 'var(--popover)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      color: 'var(--foreground)',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="v" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <input
              readOnly
              value="Sample Video Title | Planet Coaster 2"
              className="w-full h-9 px-3 rounded-md bg-card border border-input text-foreground text-xs"
            />

            <div className="flex flex-wrap gap-2">
              <button type="button" className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium text-xs">
                Primary Action
              </button>
              <button type="button" className="h-8 px-3 rounded-md bg-secondary text-secondary-foreground border border-border text-xs">
                Secondary
              </button>
              <button type="button" className="h-8 px-3 rounded-md bg-destructive text-destructive-foreground text-xs">
                Delete
              </button>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-[0.6875rem] text-muted-foreground font-mono">
              <span>{activeTokens['font-size']} · LH {activeTokens['line-height']}</span>
              <span>LS {activeTokens['letter-spacing']} · R {activeTokens.radius}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Validated tweakcn CSS Importer */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Import Theme CSS from tweakcn.com</h2>
            <p className="text-[0.6875rem] text-muted-foreground">
              Paste CSS exported from tweakcn. Every variable name, color, font size &amp; line-height is checked before applying.
            </p>
          </div>
          <Select
            compact
            ariaLabel="Target theme mode for import"
            value={importTarget}
            onValueChange={(v) => setImportTarget(v as 'active' | 'dark' | 'light')}
            options={[
              { value: 'active', label: `Apply to detected / ${mode}` },
              { value: 'dark', label: 'Apply to Dark mode' },
              { value: 'light', label: 'Apply to Light mode' },
            ]}
          />
        </div>

        <textarea
          rows={6}
          value={cssDraft}
          onChange={(e) => setCssDraft(e.target.value)}
          placeholder={`:root {\n  --background: oklch(0.985 0 0);\n  --primary: oklch(0.205 0 0);\n  --chart-1: oklch(0.55 0.15 240);\n  --radius: 0.5rem;\n  --font-size: 16px;\n}`}
          className="w-full p-3 rounded-md bg-background border border-input font-mono text-[0.6875rem] text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-ring"
        />

        {validation && (
          <div className="space-y-2.5">
            <div
              className={`rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 ${
                validation.valid
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-foreground'
                  : 'border-destructive/40 bg-destructive/10 text-destructive'
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                {validation.valid ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
                {validation.valid
                  ? `Ready: ${validation.acceptedCount} valid token(s) matched (${validation.modeDetected} block)`
                  : `Cannot apply yet: ${validation.invalidValues.length} invalid value(s), ${validation.acceptedCount} valid`}
              </span>
              <button
                type="button"
                disabled={!validation.valid}
                onClick={handleApplyImport}
                className="h-7 px-3 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
              >
                <Upload className="w-3 h-3" /> Apply Validated Theme
              </button>
            </div>

            {validation.invalidValues.length > 0 && (
              <div className="rounded-lg border border-destructive/30 bg-background p-3 space-y-1 text-[0.6875rem]">
                <div className="font-semibold text-destructive">Invalid values (fix before applying):</div>
                {validation.invalidValues.map((iv) => (
                  <div key={iv.name} className="font-mono text-muted-foreground">
                    <span className="text-foreground">{iv.name}</span>: &ldquo;{iv.value}&rdquo; — {iv.reason}
                  </div>
                ))}
              </div>
            )}

            {validation.unknownTokens.length > 0 && (
              <div className="rounded-lg border border-border bg-background p-3 space-y-1 text-[0.6875rem]">
                <div className="font-semibold text-foreground">
                  Ignored {validation.unknownTokens.length} unsupported token(s):
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {validation.unknownTokens.slice(0, 12).map((u) => (
                    <span key={u.name} className="px-1.5 py-0.5 rounded-sm bg-secondary font-mono text-[0.625rem] text-muted-foreground">
                      {u.name}
                      {u.suggestion ? ` → use ${u.suggestion}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <Dialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        title="Save Custom Theme Preset"
        description="Adds your current colors, fonts, text size, spacing, and roundness to the Theme Preset dropdown."
      >
        <div className="space-y-3 text-xs">
          <input
            autoFocus
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && presetName.trim()) handleSavePreset();
            }}
            placeholder="e.g. My Studio Blue"
            className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSaveOpen(false)}
              className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!presetName.trim()}
              onClick={handleSavePreset}
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium cursor-pointer disabled:opacity-40"
            >
              Save Preset
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
