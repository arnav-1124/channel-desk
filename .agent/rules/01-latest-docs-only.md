# Rule 01 — Latest Official Documentation Only (STRICT)

This rule is **mandatory and non-negotiable** for every human or AI agent working on `ChannelDesk`.

## Core Rule
Before **installing**, **upgrading**, **configuring**, or **writing API code** for ANY dependency, package, framework, plugin, or Rust crate, **always read and verify against the latest official documentation** (via web docs / official release notes / Context7 / crate docs).

**NEVER** rely on memorized or outdated patterns from older major versions.

## Stack Watchlist (Known Breaking-Change Traps)
- **Tauri v2 (`tauri`, `@tauri-apps/*`)**: Always use v2 capability permissions (`src-tauri/capabilities/*.json`), v2 plugins (`dialog`, `fs`, `opener`), and v2 config schema — never v1 `allowlist`.
- **TanStack Router (`@tanstack/react-router`, `@tanstack/router-plugin`)**: Place `tanstackRouter({ target: 'react', autoCodeSplitting: true })` from `@tanstack/router-plugin/vite` **before** `@vitejs/plugin-react` in `vite.config.ts`.
- **Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`)**: CSS-first `@import "tailwindcss";` and `@theme` tokens — **never** create a legacy `tailwind.config.js` or use v3 directives.
- **Zod v4 (`zod`)**: Use unified `error` parameter (not `required_error` / `invalid_type_error`), top-level `z.email()` / `z.url()`, `z.string().min(1)` (not removed `.nonempty()`), and `z.flattenError()`.
- **React 19 / Vite / TypeScript**: Verify current peer deps, strict compiler options, and plugin compatibility before adding packages.
- **Rust / Cargo crates (`serde`, `walkdir`, `notify`, `tokio`, etc.)**: Check current crate versions on `crates.io` / `docs.rs` before adding to `Cargo.toml`.

## Checklist When Adding or Updating a Dependency
1. Check the latest stable release & official migration/setup guide.
2. Confirm license, maintenance health, and Tauri v2 / Windows WebView2 compatibility.
3. Update `.agent/memory/DECISIONS.md` if the addition introduces a major architectural pattern.
4. Run `npm run typecheck && npm run build` (and `cargo check` once Rust is installed) immediately after.
