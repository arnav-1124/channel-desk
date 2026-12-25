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

### L-005 · 2026-12-23 · Vercel/Supabase Shell Quality · `ui` · `active`
- **Problem:** Initial sidebar was a fixed `w-56` static column with no drag-resize, no collapse/expand toggle, no keyboard shortcut, no tooltips, and no contextual top bar.
- **Solution:** Built `AppSidebar.tsx` (drag-to-resize `188px–360px` + snap-collapse + double-click reset + `Ctrl+B` toggle + Radix dark tooltips + live channel quick-list), `TopBar.tsx` (live breadcrumbs + status chip), and `components/ui/Tooltip.tsx` (`@radix-ui/react-tooltip`).
- **Permanent Rule:** Every page and layout control in `ChannelDesk` must meet **Vercel / Supabase desktop app quality**: resizable/collapsible side panels where appropriate, crisp hairline borders (`white/[0.08]`), custom Radix dark tooltips/selects/popovers/dialogs (zero native `title` popups or raw unpolished widgets), keyboard shortcuts, and contextual breadcrumbs.

### L-006 · 2026-12-23 · Tauri v2 DnD & Zero Native Controls · `ui` / `tauri` · `active`
- **Problem:** (1) HTML5 `draggable` / `onDragStart` / `onDrop` Kanban drag-and-drop failed inside Tauri v2 WebView2 on Windows because WebView2 intercepts HTML5 drag events by default for OS file drops; (2) native `<input type="checkbox">`, `<input type="date">`, `<input type="range">`, and Funnel `title=` attributes crept into Overview, MetadataTab, and MediaTab; (3) `ChannelsPage` banner `z-10` clipped the avatar; (4) `PUBLISHED` column stretched vertically with 41 items.
- **Solution:** Replaced HTML5 DnD with **pointer-event drag-and-drop** (`onPointerDown` + floating ghost + `document.elementsFromPoint` hit-testing `[data-status-col]`) and capped Kanban columns at `max-h-[420px] overflow-y-auto`. Built zero-dependency shadcn/ui-style `Checkbox.tsx` (indeterminate support), `DatePicker.tsx` (auto-flipping dark popover calendar), and `Slider.tsx` (`role="slider"` + pointer/keyboard). Replaced Funnel `title=` with Radix `Tooltip`. Fixed avatar `z-20`.
- **Permanent Rule:** **Never** rely on HTML5 `draggable` inside Tauri v2 WebView2 — always use pointer-event drag-and-drop. **Never** ship raw `<input type="checkbox">`, `<input type="date">`, `<input type="range">`, `<select>`, or native `title=` tooltips in `src/` — always use `src/components/ui/`.

### L-007 · 2026-12-23 · Existing Folder Slugs & Tauri String Errors · `backend` / `ipc` · `active`
- **Problem:** Bulk status update failed with a generic `Bulk update failed` banner after updating the first 3 `raat-ki-kahaniyan` items + `sh01-PgvNa7J3GWg`. Root causes: (1) `update_item_meta_impl` and other existing-folder lookups called `sanitize_slug()` instead of validating the actual folder segment, mutating underscores/uppercase in real YouTube-imported folders (`sh02-6iLcV_vSrRs`, `sh05-17UT_PFRV_g`) into hyphens (`sh02-6ilcv-vsrrs`), which did not exist on disk; (2) `WorkspaceContext.tsx` checked `e instanceof Error ? e.message : 'Bulk update failed'`, discarding plain-string Tauri IPC rejections.
- **Solution:** Added `validate_existing_segment(raw: &str)` in `src-tauri/src/security/mod.rs` (preserves `_`, uppercase, spaces, and Unicode while blocking empty, `.`, `..`, `/`, `\`), switched all existing-folder lookups in `src-tauri/src/commands/mod.rs` to use it, and added `formatErr(e, fallback)` in `src/app/WorkspaceContext.tsx` so plain-string Tauri errors are surfaced verbatim. Added Rust unit tests covering underscore/mixed-case folder updates and traversal blocking.
- **Permanent Rule:** Only call `sanitize_slug()` when **creating** new folders — always use `validate_existing_segment()` for **existing** disk folders. Always unwrap plain-string Tauri IPC rejections (`typeof e === 'string'`) instead of falling back to generic error banners.

### L-008 · 2026-12-23 · Zero-Lag Pointer Drag Ghost & Grab Offset · `ui` / `perf` · `active`
- **Problem:** Kanban pointer drag felt very laggy and the floating ghost jumped far to the side when grabbing the center of a card. Root causes: (1) `setActiveDrag()` ran on every `pointermove` pixel, re-rendering all 44 `ItemCard`s + Radix `<Select>`s at 120Hz; (2) ghost used `left: x + 12, top: y - 18` inside a `space-y-5` flex/block container instead of `document.body` portal + grab offset (`clientX - rect.left`, `clientY - rect.top`); (3) drops weren't optimistic and missed column rect fallback.
- **Solution:** Extracted `src/features/dashboard/useKanbanDrag.tsx` — moves a `createPortal(..., document.body)` ghost via direct DOM `transform: translate3d(...)` inside `requestAnimationFrame` (**0 React re-renders per pixel**), anchors to exact grab `(offsetX, offsetY)`, caches column rects on drag start with `elementsFromPoint` fallback, memoized `ItemCard`, and added optimistic `updateItem` with automatic rollback.
- **Permanent Rule:** Never put high-frequency pointer coordinates (`pointermove`) in React state or omit grab offsets / portals on drag ghosts. Always drive drag ghosts with a ref + `requestAnimationFrame` + `translate3d`.

### L-009 · 2026-12-23 · Persistent Kanban Reordering & Channel Banner Framing · `ui` / `data` · `active`
- **Problem:** (1) Cross-column Kanban drops worked, but dragging a card up/down inside the same column snapped back because `meta.json` had no `position` field and there was no insertion indicator; (2) on the Channels page, `-mt-9` sat on the whole avatar+title flex row (`items-end`), pulling the channel name up onto the bottom edge of the banner; (3) YouTube's exported `banner.jpg` for `@urokaproduction` had solid white pillarbox margins baked into the `2048x339` file itself, hiding the blurred backdrop.
- **Solution:** Added optional `position: Option<f64>` (`models/mod.rs`, `scanner/mod.rs`, `schemas.ts`), `src/features/dashboard/kanbanOrder.ts` (deterministic sort + midpoint fractional spacing so reorders normally write 1 `meta.json`), zero-layout-shift emerald `DropLine`, `applyMetaUpdates()` optimistic batch save in `WorkspaceContext.tsx`. Extracted `src/features/channels/ChannelBanner.tsx` (non-destructive canvas edge-margin detection + `clipPath` over blurred artwork backdrop, failing silently on CORS taint) and moved `-mt-10` onto the avatar only so titles always sit cleanly inside the dark header row.
- **Permanent Rule:** Keep negative overlap margins (`-mt-*`) strictly on overlapping avatars, never on text rows. Never destructively modify user banner/media files on disk — trim baked-in pillarboxes only at preview time with graceful fallback.

### L-010 · 2026-12-23 · Plain Everyday Creator Language (Zero Dev Jargon) · `ux` / `copy` · `active`
- **Problem:** User-facing labels across `/tools`, `/channels`, Overview, and Sidebar leaked developer terminology (`OAuth`, `0 API Calls`, `Canvas2D`, `iframe`, `XML feed`, `11-char video ID`, `Sync-safe JSON`, `Save channel.json`, `slug`, `youtube-nocookie.com`) and `UtilitiesTab` inputs lacked visible labels and plain descriptions.
- **Solution:** Rewrote `UtilitiesTab.tsx` with plain 1–2 line explanations for every tool, visible labels & helpful hints on every input, and replaced the raw date text input with `DatePicker`. Audited and replaced dev jargon across `tools.tsx`, `CalculatorsTab.tsx`, `SeoPolicyTab.tsx`, `SafeZoneTab.tsx`, `channels.tsx`, `index.tsx`, and `AppSidebar.tsx`.
- **Permanent Rule:** Write all UI text for a non-technical YouTube creator. Every tool/panel must include a plain 1–2 line explanation of what it does, and every input must have a visible label above it (never placeholder-only). Keep internal terms (`JSON`, `OAuth`, `API`, `Canvas2D`, `slug`, `iframe`, `XML`, `regex`) out of user-facing labels.

### L-011 · 2026-12-24 · Tooltips on Every Action & Lightweight Cloud Sync · `ux` / `storage` · `active`
- **Problem:** Newly added buttons/icons (Banner/Photo upload, Refresh, Recycle, Export, Copy, Board/List/Calendar toggles, Show Archived) lacked hover tooltips, and forcing raw `.mp4`/`.wav` files into the synced metadata folder caused unnecessary local disk bloat and false `"No Video"` warnings for published/cloud-stored videos.
- **Solution:** Added Radix dark `<Tooltip>` across all new action/icon controls (`channels.tsx`, `ExportBar.tsx`, `MetadataTab.tsx`, `content.tsx`). Added optional `cloudLinks` (`videoUrl`, `audioUrl`, `thumbUrl`, `captionsUrl`) in `models/mod.rs`, `schemas.ts`, and `MetadataTab.tsx`; updated `scanner/mod.rs` to suppress missing-file warnings when a Cloud Link is present or status is `published`; added a universal Google Drive / OneDrive / Dropbox setup guide in `settings.tsx`.
- **Permanent Rule:** Always attach a concise plain-English `<Tooltip>` to every new icon button, toggle, or action control. Keep the synced `ChannelDesk-Data` folder lightweight (metadata/scripts/covers only) and support optional cloud URLs for heavy media so it works universally on any drive (Web or Desktop).
