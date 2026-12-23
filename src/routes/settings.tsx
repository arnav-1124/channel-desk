import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Folders &amp; Data Contract</h1>
        <p className="text-xs text-ink-secondary mt-1">
          ChannelDesk stores zero data in a locked cloud database. Every file stays readable in your chosen drive folder.
        </p>
      </div>

      <pre className="rounded-xl border border-border-subtle bg-surface p-5 text-[11.5px] font-mono text-ink-secondary overflow-x-auto leading-relaxed">{`<Any-Drive-Root>/
└── channels/
    └── <channel-slug>/
        ├── channel.json          # Optional defaults (tags, footer, language)
        ├── assets/               # Shared logos, banners, intros
        ├── videos/<item-slug>/   # meta.json, script.md, *.mp4, *.srt, thumb*.png
        ├── shorts/<item-slug>/   # Same flexible layout (9:16)
        └── posts/<item-slug>/    # Community posts, polls, images`}</pre>
    </div>
  );
}
