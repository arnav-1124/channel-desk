import { createRootRoute, Link, Outlet } from '@tanstack/react-router';
import { FolderCog, LayoutDashboard, Tv } from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/channels', label: 'Channels', icon: Tv },
  { to: '/settings', label: 'Folders', icon: FolderCog },
] as const;

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="h-full w-full flex bg-canvas text-ink-primary overflow-hidden">
      <aside className="w-56 shrink-0 border-r border-border-subtle bg-surface flex flex-col">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-border-subtle">
          <div className="w-7 h-7 rounded-lg bg-white text-black font-bold text-xs flex items-center justify-center">
            CD
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">ChannelDesk</div>
            <div className="text-[10px] text-ink-muted">Local-First Studio Ops</div>
          </div>
        </div>

        <nav className="p-2 flex flex-col gap-1 flex-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === '/' }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-xs text-ink-secondary hover:bg-white/[0.05] hover:text-ink-primary transition-colors [&.active]:bg-white/[0.09] [&.active]:text-white [&.active]:font-medium"
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-border-subtle text-[10.5px] text-ink-muted">
          No cloud lock-in · Per-item <code className="text-ink-secondary">meta.json</code>
        </div>
      </aside>

      <main className="flex-1 min-w-0 h-full overflow-y-auto">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
