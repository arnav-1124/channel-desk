# Rule 03 — Local-First Data Contract & Drive Safety

## Core Principle
The user's connected folder **is the database**. It must work cleanly on **any drive** (local SSD, external HDD, Google Drive, OneDrive, Dropbox) with zero app lock-in.

## Flexible Folder Hierarchy
```text
<Connected-Root>/
├── channels/                     # Your own channels (counted in Dashboard & Pipeline)
│   └── <channel-slug>/
│       ├── channel.json          # Optional channel metadata & upload defaults
│       ├── assets/               # Shared logos, banners, intros, audio kits
│       ├── videos/
│       │   └── <item-slug>/
│       │       ├── meta.json     # Optional sidecar (status, position, archived, SEO, chapters)
│       │       ├── script.md     # Also auto-detects raw-story*.md, storyboard*.md
│       │       ├── review.json   # Optional timestamped review comments
│       │       ├── *.mp4 / *.mov / *.webm
│       │       ├── *.wav / *.mp3 / *.m4a
│       │       ├── *.srt / *.vtt
│       │       └── thumb*.png / *.jpg / *.webp
│       ├── shorts/
│       │   └── <item-slug>/      # Same flexible layout, 9:16 default
│       └── posts/
│           └── <item-slug>/      # Community posts, polls, images
├── watchlist/                    # Competitor / inspiration channels (kept separate from KPIs)
│   └── <channel-slug>/
│       ├── channel.json          # Includes publicStats snapshot
│       ├── stats-history.json    # Append-only growth snapshots on refresh
│       ├── assets/               # Banner & profile pic
│       ├── videos/ & shorts/     # Public metadata, views/likes/comments, thumbnails
└── .trash/                       # Soft recycle folder (safe delete; never hard-wipes)
```

## Sync & Data Safety Rules
1. **No Monolithic DB**: Store one small `meta.json` per Video/Short/Post to avoid cloud-sync conflicts.
2. **Graceful Defaults**: Folders without `meta.json` or `channel.json` are still discovered as `draft` items — never crash or skip them silently.
3. **Zero Media Duplication**: Stream/preview media directly in-place from disk; never copy large MP4/WAV files into app directories.
4. **C: Drive Hygiene (Dev)**: Keep `RUSTUP_HOME`, `CARGO_HOME`, and `CARGO_TARGET_DIR` on `D:\` (outside cloud-synced directories).
