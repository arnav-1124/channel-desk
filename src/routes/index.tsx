import { createFileRoute } from '@tanstack/react-router';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { isTauriRuntime } from '@/lib/storageAdapter';

function RootIndex() {
  return isTauriRuntime() ? <DashboardPage /> : <LandingPage />;
}

export const Route = createFileRoute('/')({
  component: RootIndex,
});
