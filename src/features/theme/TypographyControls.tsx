import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import {
  FONT_OPTIONS,
  MONO_FONT_OPTIONS,
  type ThemeTokenKey,
  type ThemeTokens,
} from '@/lib/themeEngine';

function parseNum(val: string | undefined, fallback: number): number {
  const m = (val ?? '').match(/-?[\d.]+/);
  return m ? Number(m[0]) : fallback;
}

export function TypographyControls({
  tokens,
  onUpdate,
}: {
  tokens: ThemeTokens;
  onUpdate: (key: ThemeTokenKey, value: string) => void;
}) {
  const radiusPx = Math.round(
    (tokens.radius ?? '0.5rem').toLowerCase().endsWith('px')
      ? parseNum(tokens.radius, 8)
      : parseNum(tokens.radius, 0.5) * 16,
  );
  const fontSizePx = Math.round(parseNum(tokens['font-size'], 16));
  const lineHeight = Number(parseNum(tokens['line-height'], 1.5).toFixed(2));
  const letterSpacing = Number(parseNum(tokens['letter-spacing'], 0).toFixed(3));
  const spacingRem = Number(parseNum(tokens.spacing, 0.25).toFixed(3));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-muted-foreground">UI Font</span>
          <Select
            ariaLabel="Choose app font"
            value={FONT_OPTIONS.find((f) => f.value === tokens['font-sans'])?.id ?? 'inter'}
            onValueChange={(id) => {
              const found = FONT_OPTIONS.find((f) => f.id === id);
              if (found) onUpdate('font-sans', found.value);
            }}
            options={FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-muted-foreground">Code / Numbers Font</span>
          <Select
            ariaLabel="Choose monospace font"
            value={MONO_FONT_OPTIONS.find((f) => f.value === tokens['font-mono'])?.id ?? 'jetbrains'}
            onValueChange={(id) => {
              const found = MONO_FONT_OPTIONS.find((f) => f.id === id);
              if (found) onUpdate('font-mono', found.value);
            }}
            options={MONO_FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5 pt-1">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Font Size</span>
            <span className="font-mono text-foreground">{fontSizePx}px</span>
          </div>
          <Slider
            ariaLabel="Base font size"
            min={13}
            max={19}
            step={1}
            value={fontSizePx}
            onChange={(px) => onUpdate('font-size', `${px}px`)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Line Height</span>
            <span className="font-mono text-foreground">{lineHeight.toFixed(2)}</span>
          </div>
          <Slider
            ariaLabel="Line height"
            min={1.25}
            max={1.85}
            step={0.05}
            value={lineHeight}
            onChange={(v) => onUpdate('line-height', v.toFixed(2))}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Letter Spacing</span>
            <span className="font-mono text-foreground">{letterSpacing.toFixed(3)}em</span>
          </div>
          <Slider
            ariaLabel="Letter spacing"
            min={-0.03}
            max={0.06}
            step={0.005}
            value={letterSpacing}
            onChange={(v) => onUpdate('letter-spacing', `${v.toFixed(3)}em`)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Corner Roundness</span>
            <span className="font-mono text-foreground">{radiusPx}px</span>
          </div>
          <Slider
            ariaLabel="Corner radius"
            min={0}
            max={18}
            step={1}
            value={radiusPx}
            onChange={(px) => onUpdate('radius', `${px}px`)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Layout Spacing</span>
            <span className="font-mono text-foreground">{spacingRem.toFixed(3)}rem</span>
          </div>
          <Slider
            ariaLabel="Layout spacing scale"
            min={0.22}
            max={0.28}
            step={0.005}
            value={spacingRem}
            onChange={(v) => onUpdate('spacing', `${v.toFixed(3)}rem`)}
          />
        </div>
      </div>
    </div>
  );
}
