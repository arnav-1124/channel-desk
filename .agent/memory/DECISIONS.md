# Architectural Decisions

| ID | Date | Decision | Rationale |
| :--- | :--- | :--- | :--- |
| D-001 | 2026-12-23 | **Fresh repo at `D:\channel-desk`** | Avoids carrying legacy animation/WAV git bloat, keeps C: drive and Google Drive clean. |
| D-002 | 2026-12-23 | **Universal Local-First Channel Manager** | Decouples operations/publishing prep from production tools (Blender, DaVinci, CapCut, etc.). |
| D-003 | 2026-12-23 | **Tauri v2 + Rust + Vite + React 19 + TS** | Faster, smaller, and better fit than Next.js static export (no SSR/Node server needed in desktop WebView). |
| D-004 | 2026-12-23 | **TanStack Router + Tailwind v4 + Zod v4** | Type-safe file-based routing, CSS-first v4 styling, fast v4 schema validation. |
| D-005 | 2026-12-23 | **Per-item `meta.json` (no monolithic DB)** | Cloud-sync friendly across Google Drive / OneDrive / local drives; human-readable & zero lock-in. |
| D-006 | 2026-12-23 | **Strict Latest-Docs-Only Rule** | Prevents deprecated v1/v3 API drift across Tauri, Tailwind, Zod, TanStack Router, and Rust crates. |
| D-007 | 2026-12-23 | **Future-Proof Provider Adapters (Roadmap)** | Keep core domain decoupled behind clean adapters (`StorageAdapter`, future `YouTubeApiAdapter`, `AiSuiteAdapter`, `MediaToolAdapter` for `yt-dlp`/`ffmpeg`). Note: YouTube Data API v3 handles upload/metadata/analytics (NOT downloading third-party videos — that requires an explicit sidecar like `yt-dlp` with user-side ToS compliance). |
| D-008 | 2026-12-23 | **Zero-AI, Zero-OAuth Creator Tools Suite** | Prioritize deterministic, fast, local creator utilities (calculators, SEO score, local policy risk pre-check, YouTube Studio CSV analytics import, RSS/Embed/Timestamp/APA formatters, Canvas safe-zone resizer) before any external integration. Keep `yt-dlp`/`ffmpeg` opt-in (auto-detected / user-managed, no GPL bundling inside installer). |
| D-009 | 2026-12-24 | **Dashboard/Pipeline Split, Edit Drawer, Watchlist & Web Transparency** | `/` is strictly **Dashboard** (KPIs + filterable graphs); `/content` is **Content Pipeline** (Kanban, List, Calendar, creation). Clicking any item opens a **right-to-left resizable Edit Drawer** with 1-click Copy buttons on every publishable field. Channels split into **My Channels** (`channels/`) vs **Watchlist** (`watchlist/`) with public stats snapshots so competitors never pollute owned KPIs. Deployment model is **website + optional desktop download**; UI transparently badges Web vs Desktop capabilities. |
