import { createFileRoute } from '@tanstack/react-router';
import { Check, Globe, HardDrive, Lock, Minus, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import {
  CAPABILITY_MATRIX,
  NETWORK_ACTIVITIES,
  OFFLINE_FEATURES,
  PRIVACY_PROMISES,
} from '@/lib/appTransparency';

export const Route = createFileRoute('/transparency')({
  component: TransparencyPage,
});

function TransparencyPage() {
  const { inTauri } = useWorkspace();

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">How It Works &amp; Privacy</h1>
          <p className="text-xs text-muted-foreground mt-1">
            A plain-English summary of what runs offline on your computer, what touches the internet, and how Web compares to Desktop.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border text-[0.6875rem] font-medium text-foreground">
          <ShieldCheck className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          {inTauri ? 'Running Desktop App' : 'Running Web Preview'}
        </span>
      </header>

      {/* Core Promises */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PRIVACY_PROMISES.map((p) => (
          <div key={p.title} className="rounded-lg border border-border bg-card/86 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{p.title}</span>
            </div>
            <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">{p.detail}</p>
          </div>
        ))}
      </section>

      {/* Offline vs Network */}
      <section className="rounded-xl border border-border bg-card/86 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-muted-foreground shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">100% Offline Features (Never Leave Your PC)</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {OFFLINE_FEATURES.map((feat) => (
            <div key={feat} className="flex items-center gap-2 text-muted-foreground">
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{feat}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Exact On-Demand Network Calls */}
      <section className="rounded-xl border border-border bg-card/86 overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">On-Demand Internet Lookups</h2>
            <p className="text-[0.6875rem] text-muted-foreground">These only run when you explicitly click their button. No background polling.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-border text-[0.65625rem] uppercase tracking-wider text-muted-foreground bg-muted/50">
              <tr>
                <th className="py-2.5 px-4">Feature</th>
                <th className="py-2.5 px-4">When It Runs</th>
                <th className="py-2.5 px-4">Site Contacted</th>
                <th className="py-2.5 px-4">What Is Sent / Received</th>
                <th className="py-2.5 px-4">Login?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {NETWORK_ACTIVITIES.map((row) => (
                <tr key={row.id} className="hover:bg-accent/40 transition-colors">
                  <td className="py-3 px-4 font-medium text-foreground align-top whitespace-nowrap">
                    {row.feature}
                    {row.desktopOnly && (
                      <span className="ml-2 px-1.5 py-px rounded-sm bg-secondary text-[0.625rem] text-muted-foreground font-normal">
                        Desktop
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground align-top">{row.trigger}</td>
                  <td className="py-3 px-4 font-mono text-[0.6875rem] text-foreground align-top">
                    {row.hosts.map((h) => (
                      <div key={h}>{h}</div>
                    ))}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground align-top space-y-0.5">
                    <div><strong className="text-foreground">Sent:</strong> {row.dataSent}</div>
                    <div><strong className="text-foreground">Got:</strong> {row.dataReceived}</div>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <span className="px-2 py-0.5 rounded-sm bg-secondary text-[0.65625rem] font-medium text-foreground">
                      {row.loginRequired}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Web vs Desktop Matrix */}
      <section className="rounded-xl border border-border bg-card/86 overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Web Version vs. Desktop App</h2>
          <p className="text-[0.6875rem] text-muted-foreground">Transparent side-by-side limits so you always know what works where.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-border text-[0.65625rem] uppercase tracking-wider text-muted-foreground bg-muted/50">
              <tr>
                <th className="py-2.5 px-4">Capability</th>
                <th className="py-2.5 px-4 text-center">Web</th>
                <th className="py-2.5 px-4 text-center">Desktop</th>
                <th className="py-2.5 px-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {CAPABILITY_MATRIX.map((row) => (
                <tr key={row.feature}>
                  <td className="py-2.5 px-4 font-medium text-foreground">{row.feature}</td>
                  <td className="py-2.5 px-4 text-center">
                    {row.web ? <Check className="w-4 h-4 mx-auto text-emerald-500" /> : <Minus className="w-4 h-4 mx-auto text-muted-foreground/50" />}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    {row.desktop ? <Check className="w-4 h-4 mx-auto text-emerald-500" /> : <Minus className="w-4 h-4 mx-auto text-muted-foreground/50" />}
                  </td>
                  <td className="py-2.5 px-4 text-muted-foreground">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-[0.6875rem] text-muted-foreground">
        Safety note: Normal public lookups (importing one channel occasionally or checking ideas) do not hurt your YouTube account or recommendations. Avoid high-volume automated scraping and never share your primary account cookies.
      </p>
    </div>
  );
}
