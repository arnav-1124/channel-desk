import { useEffect, useState } from 'react';
import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ThemeProvider } from '@/app/ThemeContext';
import { WorkspaceProvider, useWorkspace } from '@/app/WorkspaceContext';
import { AppSidebar } from '@/components/shell/AppSidebar';
import { TopBar } from '@/components/shell/TopBar';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { UniverseBackdrop } from '@/components/shell/UniverseBackdrop';
import { DesktopOnlyProvider } from '@/components/ui/DesktopOnlyDialog';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { applyRouteSeo } from '@/lib/seo';
import { isTauriRuntime } from '@/lib/storageAdapter';

export const Route = createRootRoute({
  component: () => (
    <ThemeProvider>
      <TooltipProvider>
        <DesktopOnlyProvider>
          <WorkspaceProvider>
            <RootLayout />
          </WorkspaceProvider>
        </DesktopOnlyProvider>
      </TooltipProvider>
    </ThemeProvider>
  ),
});

function RootLayout() {
  const { toast } = useWorkspace();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLanding = !isTauriRuntime() && (pathname === '/' || pathname === '');

  useEffect(() => {
    applyRouteSeo(pathname);
    setMobileMenuOpen(false);
  }, [pathname]);

  const triggerSidebarShortcut = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }));
  };

  if (isLanding) {
    return (
      <div className="relative h-full w-full overflow-y-auto overflow-x-hidden bg-background text-foreground">
        <div className="relative z-10 min-h-full">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-background text-foreground">
      <UniverseBackdrop />

      {/* Full-bleed app chrome with transparent main canvas so the universe shows directly behind every page */}
      <div className="relative z-10 h-full w-full flex overflow-hidden">
        <AppSidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

        <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-transparent">
          <TopBar
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />
          <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden relative bg-transparent">
            <div key={pathname} className="cd-page-in min-h-full">
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </div>
          </main>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onToggleSidebar={triggerSidebarShortcut} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[95] max-w-[92vw] text-center px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
