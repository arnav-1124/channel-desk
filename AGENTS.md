# Agent Entrypoint — `ChannelDesk` (`channel-desk`)

Local-first, folder-connected desktop app (**Tauri v2 + Rust + Vite + React 19 + TypeScript + TanStack Router + Tailwind CSS v4 + Zod v4**) for managing multiple creator channels (videos, shorts, posts, scripts, thumbnails, captions, tags, descriptions, review notes, and upload packs) from **any local or cloud-synced drive**.

Before planning, installing, editing, or reviewing code, read:

1. `.agent/rules/01-latest-docs-only.md` — **STRICT MANDATORY RULE: latest official documentation only.**
2. `.agent/rules/02-architecture-and-modularity.md` — non-monolithic modular architecture, security, error handling, and UI standards.
3. `.agent/rules/03-local-first-data-contract.md` — flexible folder hierarchy, per-item `meta.json`, sync safety (Google Drive / OneDrive / local), and zero media copying.
4. `.agent/memory/DECISIONS.md` — locked tech stack & architectural decisions.
5. `.agent/memory/LESSONS_LOG.md` — past mistakes, root causes, and permanent prevention rules.
6. `.agent/history/INDEX.md` — concise date-divided session history.

## Non-Negotiable Constraints
- **Latest Official Docs Only**: Never rely on stale training weights for APIs, configs, plugins, or Rust crates. Always verify against current official documentation before installing, configuring, or editing.
- **Zero Monoliths**: Target `< 400` lines per file (hard cap `500`). Split features cleanly (`app/`, `features/`, `components/ui/`, `lib/`, `src-tauri/src/`).
- **Local-First & Sync-Safe**: Never copy user MP4/WAV/PNG files into the app. Never use a single monolithic `db.json` that causes cloud-sync conflicts — store one tiny `meta.json` per video/short/post.
- **No Fake Features**: Never ship unwired API key tabs, dead buttons, or silent `.catch(() => {})` failures. Every visible control must work cleanly and surface real errors.
- **No Direct YouTube API in v1**: Focus on rock-solid local management, readiness checks, realistic previews, and one-click Copy Upload Packs.
- **Keep C: Drive Free on Windows**: Store `RUSTUP_HOME`, `CARGO_HOME`, and `CARGO_TARGET_DIR` on `D:\` (never inside cloud-synced folders).
- **Git Discipline**: Commit/push only after explicit user approval of a milestone.
