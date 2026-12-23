# Rule 02 — Architecture, Modularity & Robustness

## Folder & File Boundaries
- Target **`< 400` lines** per file; **hard cap `500` lines**.
- Feature-sliced frontend under `src/`:
  - `src/routes/` — thin TanStack Router route entrypoints only.
  - `src/features/<domain>/` — domain UI, hooks, and helpers (`workspace`, `dashboard`, `channels`, `items`, `upload-pack`).
  - `src/components/ui/` — reusable dark UI primitives copied/adapted in **shadcn/ui style** on top of Radix UI (do **not** install `shadcn` as a dependency; no raw ugly browser number spinners, native `title` popups, or unstyled scrollbars).
  - `src/lib/` — typed Tauri `invoke` wrappers (`tauriApi.ts`), `zod` v4 schemas, formatters.
- Modular Rust backend under `src-tauri/src/`:
  - `commands/` — thin Tauri command handlers (validate & jail every path!).
  - `scanner/` — flexible folder convention scanner (read-only discovery + safe fallback when `meta.json` is absent).
  - `models/` — shared `serde` structs matching `src/lib/schemas/`.

## Reliability & Security Standards
- **Error Boundaries**: Wrap root and route outlets with a clean React `ErrorBoundary`.
- **No Silent Failures**: Never write empty `.catch(() => {})` on filesystem/Tauri calls — show actionable error states to the user.
- **Path Safety (Rust)**: Canonicalize and verify every read/write target stays strictly inside the user's connected root folder before touching disk.
- **Minimal Tauri Capabilities**: Grant only required plugin permissions in `src-tauri/capabilities/default.json` (never wildcard unrestricted shell execution).
- **No `localStorage` for Core Data**: User channel/item data always lives as readable `.json` / `.md` files inside the connected folder. Only lightweight UI prefs (window/panel width, last opened folder path) may use local storage.
- **Strict Scope (v1)**: No timeline video editor, no procedural animation renderer, no AI image/video generation, no fake/unwired API key vaults.
