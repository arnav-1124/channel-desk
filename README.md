# ChannelDesk

Local-first, folder-connected desktop app for managing multiple creator channels (**videos, shorts, posts, scripts, thumbnails, captions, descriptions, tags, review notes, and upload packs**) from **any local or cloud-synced drive**.

Built with **Tauri v2 (Rust) + Vite + React 19 + TypeScript + TanStack Router + Tailwind CSS v4 + Zod v4**.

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
   npm run dev        # Fast frontend preview
   npm run tauri dev  # Full native desktop app
   ```

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Typecheck & build frontend to `dist/`
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run tauri dev` — Run Tauri v2 desktop app in dev mode
- `npm run tauri build` — Build native desktop installer

## Documentation & Agent Rules
See [AGENTS.md](./AGENTS.md) and `.agent/` — including the strict **Latest Official Docs Only** rule (`.agent/rules/01-latest-docs-only.md`).
