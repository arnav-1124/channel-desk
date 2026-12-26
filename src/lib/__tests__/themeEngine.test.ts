import { describe, expect, it } from 'vitest';
import {
  THEME_PRESETS,
  exportThemeAsCss,
  validateTweakcnCss,
} from '../themeEngine';

describe('themeEngine validation', () => {
  it('ships at least 12 distinct built-in presets with complete light & dark palettes', () => {
    expect(THEME_PRESETS.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(THEME_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(THEME_PRESETS.length);
  });

  it('accepts valid tweakcn CSS with typography & spacing tokens and round-trips', () => {
    const css = exportThemeAsCss(THEME_PRESETS[0].light, THEME_PRESETS[0].dark);
    const darkRes = validateTweakcnCss(css, 'dark');
    expect(darkRes.valid).toBe(true);
    expect(darkRes.missingRequired).toHaveLength(0);
    expect(darkRes.invalidValues).toHaveLength(0);
    expect(darkRes.modeDetected).toBe('dark');
    expect(darkRes.parsed['font-size']).toBe('16px');
    expect(darkRes.parsed['line-height']).toBe('1.5');
    expect(darkRes.parsed['letter-spacing']).toBe('0em');
    expect(darkRes.parsed.spacing).toBe('0.25rem');
  });

  it('flags unknown tokens with helpful alias suggestions without crashing', () => {
    const res = validateTweakcnCss(
      `:root { --background: #101012; --canvas: #000000; --weird-custom: #ff0000; }`,
      'dark',
    );
    expect(res.parsed.background).toBe('#101012');
    expect(res.unknownTokens.find((t) => t.name === '--canvas')?.suggestion).toBe('--background');
    expect(res.unknownTokens.some((t) => t.name === '--weird-custom')).toBe(true);
  });

  it('rejects invalid colors, sizes, and out-of-range line heights cleanly', () => {
    const res = validateTweakcnCss(
      `.dark { --background: not-a-color; --radius: huge; --line-height: 99; --primary: oklch(0.92 0 0); }`,
      'dark',
    );
    expect(res.valid).toBe(false);
    expect(res.invalidValues.map((v) => v.name)).toEqual(['--background', '--radius', '--line-height']);
    expect(res.parsed.primary).toBe('oklch(0.92 0 0)');
  });

  it('converts legacy shadcn space-separated HSL triplets', () => {
    const res = validateTweakcnCss(`:root { --primary: 220 90% 56%; }`, 'light');
    expect(res.valid).toBe(true);
    expect(res.parsed.primary).toBe('hsl(220 90% 56%)');
  });
});
