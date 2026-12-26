import fs from 'node:fs';
import path from 'node:path';

/**
 * PERMANENT REGRESSION GUARD (Rule 05 / L-013):
 * Runs automatically in `npm test`, `npm run build`, and GitHub Actions CI.
 * Fails immediately if ANY component, page, or stylesheet bypasses Theme Studio tokens.
 */
const SRC_ROOT = path.resolve('src');

const FORBIDDEN_PATTERNS = [
  { label: 'Hardcoded hex background/text/border', regex: /\b(?:bg|text|border)-\[#[0-9a-fA-F]{3,8}\]/ },
  { label: 'Hardcoded bg-white (use bg-card / bg-background / bg-primary)', regex: /\bbg-white(?:\/|\b)/ },
  { label: 'Hardcoded text-white (use text-foreground / text-primary-foreground)', regex: /\btext-white(?:\/|\b)/ },
  { label: 'Hardcoded border-white (use border-border / border-input)', regex: /\bborder-white(?:\/|\b)/ },
  { label: 'Hardcoded text-black (use text-primary-foreground / text-foreground)', regex: /\btext-black(?:\/|\b)/ },
  {
    label: 'Hardcoded solid bg-black (modal scrims bg-black/40..95 allowed)',
    regex: /\bbg-black(?!\/(?:40|45|50|55|60|65|70|75|80|90|95)\b)\b/,
  },
  {
    label: 'Legacy theme alias (use bg-background, bg-card, bg-secondary, border-border, text-foreground, text-muted-foreground)',
    regex: /\b(?:bg-canvas|bg-surface|bg-elevated|border-border-subtle|text-ink-primary|text-ink-secondary|text-ink-muted)\b/,
  },
  { label: 'Zero-gradient policy violation', regex: /(?:linear|radial|conic)-gradient\s*\(/i },
  { label: 'Light-only washed text token (use text-*-700 dark:text-*-300)', regex: /\btext-(?:sky|emerald|amber|red|fuchsia)-200\b/ },
  { label: 'Fixed-px font size (use rem so Theme Studio Font Size scales globally)', regex: /\btext-\[\d+(?:\.\d+)?px\]/ },
  { label: 'Hardcoded arbitrary border radius (use rounded-sm/md/lg/xl/full)', regex: /\brounded-\[\d+(?:\.\d+)?px\]/ },
  { label: 'Additive --radius calc offset (use multiplicative calc(var(--radius) * k) so 0px is TRUE 0px)', regex: /--radius-[a-z0-9]+:\s*calc\(var\(--radius\)\s*[+-]/ },
];

const EXCLUDED_FILES = new Set([
  path.normalize('src/lib/themePresets.ts'),
  path.normalize('src/lib/themeEngine.ts'),
  path.normalize('src/lib/__tests__/themeEngine.test.ts'),
]);

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      const rel = path.normalize(path.relative(process.cwd(), full));
      if (!EXCLUDED_FILES.has(rel)) out.push(full);
    }
  }
  return out;
}

const files = walkFiles(SRC_ROOT);
const violations = [];

for (const file of files) {
  const rel = path.relative(process.cwd(), file).replace(/\\/g, '/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) return;
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(line)) {
        violations.push(`${rel}:${idx + 1} — ${rule.label}\n    ${line.trim()}`);
      }
    }
    // Extra check: block bare Tailwind `rounded` inside className strings (ignores var(--radius))
  if (/className=/.test(line) && /["'\s`]rounded["'\s`]/.test(line)) {
    violations.push(`${rel}:${idx + 1} — Bare Tailwind "rounded" ignores --radius (use rounded-sm / rounded-md / rounded-lg / rounded-xl)\n    ${line.trim()}`);
  }
  // Extra check: square icon buttons MUST include shrink-0 so flex layouts never squish them into skinny rectangles
  if (/className=["'`][^"'`]*\b(?:w-5 h-5|w-6 h-6|w-7 h-7|w-8 h-8|w-9 h-9|h-5 w-5|h-6 w-6|h-7 w-7|h-8 w-8|h-9 w-9)\b/.test(line) && !/\bshrink-0\b/.test(line)) {
    violations.push(`${rel}:${idx + 1} — Square icon button missing "shrink-0" (prevents flex squish)\n    ${line.trim()}`);
  }
});
}

if (violations.length > 0) {
  console.error(`\n[theme-guard] FAILED with ${violations.length} unthemed CSS violation(s):\n`);
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log(`[theme-guard] OK — ${files.length} source files verified 100% theme-token compliant.`);
