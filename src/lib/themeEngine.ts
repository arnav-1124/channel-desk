import { BUILTIN_THEME_PRESETS, type ThemePreset } from './themePresets';

export type { ThemePreset };
export const THEME_PRESETS = BUILTIN_THEME_PRESETS;

export type ThemeMode = 'dark' | 'light';

export const CORE_COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'border',
  'input',
  'ring',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'sidebar',
  'sidebar-foreground',
  'sidebar-border',
] as const;

export const EXTRA_TOKENS = [
  'radius',
  'font-sans',
  'font-mono',
  'font-size',
  'line-height',
  'letter-spacing',
  'spacing',
] as const;

export type ColorTokenKey = (typeof CORE_COLOR_TOKENS)[number];
export type ExtraTokenKey = (typeof EXTRA_TOKENS)[number];
export type ThemeTokenKey = ColorTokenKey | ExtraTokenKey;
export type ThemeTokens = Record<ThemeTokenKey, string>;

export const ALL_THEME_TOKENS: readonly ThemeTokenKey[] = [...CORE_COLOR_TOKENS, ...EXTRA_TOKENS];

const REQUIRED_TOKENS: readonly ColorTokenKey[] = [
  'background',
  'foreground',
  'card',
  'primary',
  'primary-foreground',
  'secondary',
  'muted-foreground',
  'border',
  'chart-1',
  'chart-2',
];

export const FONT_OPTIONS = [
  { id: 'inter', label: 'Inter / System Sans', value: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif' },
  { id: 'segoe', label: 'Segoe UI (Windows)', value: '"Segoe UI", system-ui, -apple-system, sans-serif' },
  { id: 'geist', label: 'Geist / Geometric', value: '"Geist", "Inter", system-ui, sans-serif' },
  { id: 'georgia', label: 'Serif (Editorial)', value: 'Georgia, "Times New Roman", serif' },
  { id: 'system', label: 'Clean Neutral', value: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
] as const;

export const MONO_FONT_OPTIONS = [
  { id: 'jetbrains', label: 'JetBrains Mono', value: '"JetBrains Mono", "Cascadia Code", ui-monospace, monospace' },
  { id: 'cascadia', label: 'Cascadia Code', value: '"Cascadia Code", Consolas, ui-monospace, monospace' },
  { id: 'consolas', label: 'Consolas', value: 'Consolas, "Courier New", ui-monospace, monospace' },
  { id: 'system-mono', label: 'System Mono', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
] as const;

export interface TokenValidationResult {
  valid: boolean;
  parsed: Partial<ThemeTokens>;
  acceptedCount: number;
  unknownTokens: Array<{ name: string; suggestion?: string }>;
  invalidValues: Array<{ name: string; value: string; reason: string }>;
  missingRequired: string[];
  modeDetected: 'dark' | 'light' | 'single';
}

const TOKEN_ALIASES: Record<string, ThemeTokenKey> = {
  bg: 'background',
  canvas: 'background',
  surface: 'card',
  elevated: 'secondary',
  'text-primary': 'foreground',
  'text-secondary': 'muted-foreground',
  'ink-primary': 'foreground',
  'ink-secondary': 'muted-foreground',
  'border-subtle': 'border',
  'sidebar-background': 'sidebar',
  'tracking-normal': 'letter-spacing',
};

function isValidCssColor(val: string): boolean {
  const v = val.trim();
  if (!v) return false;
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)) return true;
  if (/^(oklch|oklab|hsl|hsla|rgb|rgba|color-mix|color)\s*\([^;{}]+\)$/i.test(v)) return true;
  if (/^\d+(\.\d+)?\s+\d+(\.\d+)?%\s+\d+(\.\d+)?%(\s*\/\s*[\d.]+%?)?$/.test(v)) return true;
  if (/^var\(--[a-z0-9-]+\)$/i.test(v)) return true;
  return false;
}

function normalizeColorValue(val: string): string {
  const v = val.trim();
  if (/^\d+(\.\d+)?\s+\d+(\.\d+)?%\s+\d+(\.\d+)?%(\s*\/\s*[\d.]+%?)?$/.test(v)) {
    return `hsl(${v})`;
  }
  return v;
}

function isValidSize(val: string): boolean {
  return /^-?\d+(\.\d+)?(px|rem|em)$/i.test(val.trim());
}

/**
 * Parses and strictly validates pasted `tweakcn` / shadcn CSS before applying it.
 * Never lets malformed CSS or unknown variable names break the running app.
 */
export function validateTweakcnCss(rawCss: string, preferredMode: ThemeMode): TokenValidationResult {
  const hasRoot = /:root\s*\{([^}]*)\}/i.exec(rawCss);
  const hasDark = /\.dark\s*\{([^}]*)\}/i.exec(rawCss);

  let block = rawCss;
  let modeDetected: TokenValidationResult['modeDetected'] = 'single';
  if (hasDark && preferredMode === 'dark') {
    block = hasDark[1];
    modeDetected = 'dark';
  } else if (hasRoot) {
    block = hasRoot[1];
    modeDetected = hasDark ? 'light' : 'single';
  } else if (hasDark) {
    block = hasDark[1];
    modeDetected = 'dark';
  }

  const parsed: Partial<ThemeTokens> = {};
  const unknownTokens: TokenValidationResult['unknownTokens'] = [];
  const invalidValues: TokenValidationResult['invalidValues'] = [];
  const knownSet = new Set<string>(ALL_THEME_TOKENS);

  const declRe = /--([a-z0-9-]+)\s*:\s*([^;}\n]+);?/gi;
  let match: RegExpExecArray | null;
  while ((match = declRe.exec(block)) !== null) {
    const rawName = match[1].toLowerCase();
    const rawVal = match[2].trim().replace(/\s*!important\s*$/i, '');

    if (!knownSet.has(rawName)) {
      const suggestion = TOKEN_ALIASES[rawName];
      unknownTokens.push({ name: `--${rawName}`, suggestion: suggestion ? `--${suggestion}` : undefined });
      continue;
    }

    const key = rawName as ThemeTokenKey;
    if (key === 'radius' || key === 'spacing' || key === 'font-size' || key === 'letter-spacing') {
      if (!isValidSize(rawVal)) {
        invalidValues.push({ name: `--${key}`, value: rawVal, reason: 'Use a CSS size like 16px, 0.5rem, or 0.02em' });
      } else {
        parsed[key] = rawVal;
      }
    } else if (key === 'line-height') {
      const n = Number(rawVal);
      if (!Number.isFinite(n) || n < 1 || n > 2.4) {
        invalidValues.push({ name: `--${key}`, value: rawVal, reason: 'Use a number between 1.0 and 2.4 (e.g. 1.5)' });
      } else {
        parsed[key] = rawVal;
      }
    } else if (key === 'font-sans' || key === 'font-mono') {
      if (rawVal.length < 2 || rawVal.includes('<') || rawVal.includes('>')) {
        invalidValues.push({ name: `--${key}`, value: rawVal, reason: 'Enter a valid font name' });
      } else {
        parsed[key] = rawVal;
      }
    } else {
      if (!isValidCssColor(rawVal)) {
        invalidValues.push({ name: `--${key}`, value: rawVal, reason: 'Expected hex (#fff), oklch(...), hsl(...), or rgb(...)' });
      } else {
        parsed[key] = normalizeColorValue(rawVal);
      }
    }
  }

  const acceptedCount = Object.keys(parsed).length;
  const missingRequired = REQUIRED_TOKENS.filter((k) => !parsed[k]).map((k) => `--${k}`);
  const valid = acceptedCount > 0 && invalidValues.length === 0;

  return { valid, parsed, acceptedCount, unknownTokens, invalidValues, missingRequired, modeDetected };
}

export function exportThemeAsCss(light: ThemeTokens, dark: ThemeTokens): string {
  const dump = (tokens: ThemeTokens) =>
    ALL_THEME_TOKENS.map((k) => `  --${k}: ${tokens[k]};`).join('\n');
  return `:root {\n${dump(light)}\n}\n\n.dark {\n${dump(dark)}\n}\n`;
}

export function applyThemeTokensToDocument(mode: ThemeMode, tokens: ThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  for (const key of ALL_THEME_TOKENS) {
    if (tokens[key] !== undefined) {
      root.style.setProperty(`--${key}`, tokens[key]);
    }
  }
  root.style.fontSize = tokens['font-size'] || '16px';
}
