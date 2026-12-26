# Rule 05 — Universal Theme Token Contract (Zero Hardcoded Styles)

Every page, component, modal, drawer, chart, badge, and form input in `ChannelDesk` **must** respond live to the Theme Studio (`/theme`) across **all** built-in presets, custom presets, Dark/Light mode, fonts, font sizes, line height, letter spacing, spacing, and corner roundness.

## Mandatory Rules (Enforced by CI!)
1. **Semantic Tailwind v4 Tokens ONLY:**
   - Surfaces: `bg-background`, `bg-card`, `bg-popover`, `bg-secondary`, `bg-muted`, `bg-accent`, `bg-sidebar`
   - Text: `text-foreground`, `text-card-foreground`, `text-popover-foreground`, `text-muted-foreground`, `text-primary-foreground`, `text-accent-foreground`, `text-destructive`
   - Borders & inputs: `border-border`, `border-input`, `ring-ring`, `divide-border`
   - Actions & charts: `bg-primary`, `bg-destructive`, `var(--chart-1)` through `var(--chart-5)`
2. **Strictly Forbidden in UI Code:**
   - `bg-white`, `text-white`, `border-white/*`, `text-black`, solid `bg-black` (only translucent modal scrims `bg-black/50`..`bg-black/95` are permitted)
   - Arbitrary hex colors (`bg-[#...]`, `text-[#...]`, `border-[#...]`)
   - Legacy aliases (`bg-canvas`, `bg-surface`, `bg-elevated`, `border-border-subtle`, `text-ink-*`)
   - Any CSS gradient (`linear-gradient`, `radial-gradient`, `conic-gradient`)
   - Unpaired light-only pastel text tokens (`text-sky-200`, `text-amber-200`, etc.) — always pair `text-*-700 dark:text-*-300` (or `500` on icons) so both Light and Dark themes have crisp contrast.
   - Fixed-px font sizes (`text-[11px]`, `text-[10px]`, etc.) — ALWAYS use `rem` so the **Font Size** slider scales 100% of text globally.
   - Bare `rounded` or arbitrary `rounded-[Npx]` — use `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl` (or `rounded-full` strictly on circles/avatars/dots/switches).
   - Additive `--radius-*` offsets (`calc(var(--radius) + 6px)`) in `index.css` — ALWAYS scale multiplicatively (`calc(var(--radius) * 1.5)`) so **`0px` produces true razor-sharp `0px` corners everywhere**.
   - Square icon-only buttons (`w-5 h-5`..`w-9 h-9`, `h-5 w-5`..`h-9 w-9`) without **`shrink-0`** — flex containers must NEVER squish close/action buttons into skinny rectangles.
3. **Permanent Automated Gate:**
   - `scripts/check-theme-tokens.mjs` runs automatically inside `npm test`, `npm run build`, and GitHub Actions CI (`ci.yml`). **Never weaken, bypass, or disable it.**
   - Every visual UI change must pass `themeGuard.test.ts` AND be visually checked in **both Dark and Light modes** with a non-monochrome preset (e.g. *Midnight Indigo* or *Warm Paper*).
