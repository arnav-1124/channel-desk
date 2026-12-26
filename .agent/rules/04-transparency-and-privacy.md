# Rule 04 — Transparency & Living Registry

Every user-facing feature, capability difference (Web vs. Desktop), and outbound network request MUST stay documented in plain English inside **`src/lib/appTransparency.ts`** (which directly powers the **`/transparency` — "How It Works & Privacy"** page).

## Mandatory Checklist
1. Whenever adding a **new Rust network command** (`reqwest` / HTTP call) or **third-party public service**, add an entry to `NETWORK_ACTIVITIES` in `src/lib/appTransparency.ts` with:
   - Plain-English **what it does**
   - **When it runs** (e.g., only on button click — never silently in background)
   - **Exact destination host** (e.g., `youtube.com`, `returnyoutubedislikeapi.com`)
   - **Data sent / received**
   - **Login required?** (`No` / `Yes`)
2. Whenever adding a **new feature**, classify it in `CAPABILITY_MATRIX` (`Web + Desktop` vs. `Desktop Only`).
3. Keep copy scannable and non-technical (`L-010`: zero dev jargon walls of text).
