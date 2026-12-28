import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { RPM_PRESETS } from '@/lib/tools';

export function RpmCompareTool() {
  const [views, setViews] = useState(100_000);
  const chartData = RPM_PRESETS.map((p) => ({
    name: p.label.replace(' (Global)', '').replace(' (India / Mixed)', ' (IN)').replace('YouTube ', ''),
    Low: p.low,
    Mid: p.mid,
    High: p.high,
  }));

  return (
    <div className="space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <BarChart3 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>YouTube RPM Ranges ($ per 1,000 views)</span>
          </div>
          <span className="font-mono text-muted-foreground">Example views: <strong className="text-foreground">{views.toLocaleString()}</strong></span>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
              <RTooltip
                contentStyle={{
                  backgroundColor: 'var(--popover)',
                  borderColor: 'var(--border)',
                  color: 'var(--popover-foreground)',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.75rem',
                }}
                formatter={(val) => [`$${Number(val).toFixed(2)}`, '']}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              <Bar dataKey="Low" fill="var(--chart-3)" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Mid" fill="var(--chart-1)" radius={[2, 2, 0, 0]} />
              <Bar dataKey="High" fill="var(--chart-2)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-border">
          <div className="flex justify-between text-[0.6875rem]">
            <span className="text-muted-foreground">Simulate Views Across Every Niche</span>
            <span className="font-mono text-foreground">{views.toLocaleString()} views</span>
          </div>
          <Slider ariaLabel="Views for RPM comparison" min={10_000} max={2_000_000} step={10_000} value={views} onChange={setViews} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-border bg-muted/40 text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2 px-3">Niche / Format</th>
                <th className="py-2 px-3 text-right">Low</th>
                <th className="py-2 px-3 text-right">Mid</th>
                <th className="py-2 px-3 text-right">High</th>
                <th className="py-2 px-3 text-right">Est. @ {views.toLocaleString()} views (Mid)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {RPM_PRESETS.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 px-3 font-medium text-foreground">{p.label}</td>
                  <td className="py-2 px-3 text-right font-mono text-muted-foreground">${p.low.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-foreground">${p.mid.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-muted-foreground">${p.high.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                    ${((views / 1000) * p.mid).toFixed(0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
