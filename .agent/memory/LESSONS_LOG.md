# Lessons Log (Append-Only)

Carried forward from prior project experience so no architectural mistake is ever repeated.

---

### L-001 · 2026-12-23 · Repo Kickoff · `architecture` · `active`
- **Lesson from prior studio prototype:** Putting backend APIs inside Vite `configureServer()` breaks completely after `npm run build`; exposing `host: '0.0.0.0'` unauthenticated is unsafe; eagerly importing WAV/media assets bloats JS bundles past 100 MB; empty `.catch(() => {})` hides broken features; missing Error Boundaries whitescreen the app.
- **Permanent Rule in `ChannelDesk`:** All filesystem/OS access goes through **Tauri v2 Rust commands** with canonical path jailing, media is never bundled into Vite JS, React `ErrorBoundary` wraps root + routes, and every error surfaces visibly in the UI.

### L-002 · 2026-12-23 · Repo Kickoff · `dependencies` · `active`
- **Rule:** Always read only the **latest official documentation** before installing, configuring, or using any package/plugin/crate (`.agent/rules/01-latest-docs-only.md`).

### L-003 · 2026-12-23 · Repo Kickoff · `storage` · `active`
- **Rule:** Keep `RUSTUP_HOME`, `CARGO_HOME`, and `CARGO_TARGET_DIR` on `D:\` (never inside C: or cloud-synced folders) so C: drive stays free and cloud sync never locks Rust build artifacts.

### L-004 · 2026-12-23 · Vite 8 Config · `dependencies` · `active`
- **Problem:** `build.minify: 'esbuild'` failed on Vite `8.4.5` (`transformWithEsbuild` deprecated; `esbuild` no longer bundled).
- **Solution:** Removed explicit `'esbuild'` in `vite.config.ts` so Vite 8 uses its native **Oxc / Rolldown** minifier (`minify: process.env.TAURI_ENV_DEBUG ? false : true`).
- **Permanent Rule:** Never configure `minify: 'esbuild'` on Vite 8+; always rely on Vite 8's default Oxc minifier.
