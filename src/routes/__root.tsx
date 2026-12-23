import { useState } from 'react';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace } from '@/app/WorkspaceContext';
import { AppSidebar } from '@/components/shell/AppSidebar';
import { TopBar } from '@/components/shell/TopBar';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { TooltipProvider } from '@/components/ui/Tooltip';

export const Route = createRootRoute({
  component: () => (
    <TooltipProvider>
      <WorkspaceProvider>
        <RootLayout />
      </WorkspaceProvider>
    </TooltipProvider>
  ),
});

function RootLayout() {
  const { toast } = useWorkspace();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const triggerSidebarShortcut = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }));
  };

  return (
    <div className="h-full w-full flex bg-canvas text-ink-primary overflow-hidden">
      <AppSidebar />

      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <TopBar onOpenPalette={() => setPaletteOpen(true)} />
        <main className="flex-1 min-h-0 overflow-y-auto relative">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onToggleSidebar={triggerSidebarShortcut} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-white text-black text-xs font-medium shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
