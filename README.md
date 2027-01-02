# ChannelDesk

Free, local-first YouTube channel workspace & **33 creator tools** — manage multiple channels, benchmark competitors in a Watchlist, plan uploads on a Kanban board, and run fast zero-ad tools from **any local or cloud-synced drive**.

- **Web App:** https://channel-desk-two.vercel.app/ (Landing page at `/`, workspace at `/dashboard`, 33 SEO tool pages at `/tools`)
- **Desktop App (Windows `.exe` / `.msi`):** https://github.com/arnav-1124/channel-desk/releases/latest (`v1.2.2`)
- **Optional Browser Helper Extension (MV3, `$0/mo`):** [`extension/`](./extension/README.md) — runs public YouTube lookups from your own browser IP (`permissions: []`, zero cookies, `1–2` requests/check, 1h cache, max `3/hr` cap)

Built with **Tauri v2 (Rust) + Vite 8 + React 19 + TypeScript 7 + TanStack Router + Tailwind CSS v4 + Zod v4 + Recharts v3**.

## Key Capabilities
- **Web vs Desktop Transparency:** Desktop-only features (`Import from YouTube`, `Refresh All`, `Add File`, `Recycle Bin (.trash)`, `ffmpeg`/`yt-dlp` Media Toolkit) are visibly greyed out with a **`DESKTOP`** badge on Web and explain why on click.
- **Responsive Across All Devices:** Tested from `1920×1080` monitors down to `360×640` smartphones with a slide-over mobile drawer sidebar (`< 768px`) and resizable/collapsible sidebar on desktop (`Ctrl+B`).
- **Full Theme Studio (`/theme`):** 12 flat built-in presets, Dark/Light toggle, typography/spacing/radius controls, zero CSS gradients, and validated `tweakcn` CSS import.
- **Scan-First Updates:** Check for new Windows releases anytime under **Folders** (`/settings`) or via the sidebar **`v1.2.2 · Updates`** link.

## Quick Start (Windows — Keep C: Drive Clean)

1. Point Rust/Cargo caches to `D:\` **before** installing Rust:
   ```powershell
   [Environment]::SetEnvironmentVariable("RUSTUP_HOME", "D:\.rustup", "User")
   [Environment]::SetEnvironmentVariable("CARGO_HOME", "D:\.cargo", "User")
   [Environment]::SetEnvironmentVariable("CARGO_TARGET_DIR", "D:\.cargo-target", "User")
   ```
2. Install Rust (`rustup-init.exe`) and Microsoft C++ Build Tools (Desktop development with C++).
3. Install frontend deps & run:
   ```bash
   npm install
   npm test           # Theme-token guard + Vitest unit tests
   npm run dev        # Fast frontend preview
   npm run tauri dev  # Full native desktop app
   ```

## Scripts
- `npm run dev` — Start Vite dev server
- `npm test` — Run `scripts/check-theme-tokens.mjs` + `vitest run`
- `npm run build` — Theme guard, Vite build, `tsc --noEmit`, and pre-render 39 SEO HTML pages + `sitemap.xml`
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run tauri dev` — Run Tauri v2 desktop app in dev mode
- `npm run tauri build` — Build native desktop installer

## Documentation & Agent Rules
See [AGENTS.md](./AGENTS.md), [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md), [extension/README.md](./extension/README.md), and `.agent/` — including the strict **Latest Official Docs Only** rule (`.agent/rules/01-latest-docs-only.md`) and **Theme Token Contract** (`.agent/rules/05-theme-token-contract.md`).
