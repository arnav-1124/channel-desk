import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/channels')({
  component: ChannelsPage,
});

function ChannelsPage() {
  return (
    <div className="p-8 max-w-5xl mx-auto space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Channels</h1>
        <p className="text-xs text-ink-secondary mt-1">
          Channel profiles, default tags, description footers, audience flags &amp; upload checklists.
        </p>
      </div>
      <div className="rounded-xl border border-border-subtle bg-surface p-6 text-xs text-ink-muted">
        Connect a root folder on <strong className="text-ink-primary">Overview</strong> to inspect channels and manage{' '}
        <code className="text-ink-secondary">channel.json</code> defaults.
      </div>
    </div>
  );
}
