import { useState } from 'react';
import { CheckCircle2, Clock, DollarSign, HeartHandshake } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { RPM_PRESETS, calcEngagementRate, calcRevenueEstimate, calcWatchTimeProgress } from '@/lib/tools';

export function CalculatorsTab() {
  const [engViews, setEngViews] = useState(25000);
  const [engLikes, setEngLikes] = useState(1450);
  const [engComments, setEngComments] = useState(185);
  const eng = calcEngagementRate({ views: engViews, likes: engLikes, comments: engComments });

  const [subs, setSubs] = useState(640);
  const [wtViews, setWtViews] = useState(42000);
  const [avgSec, setAvgSec] = useState(165);
  const [shorts90d, setShorts90d] = useState(450000);
  const wt = calcWatchTimeProgress({ views: wtViews, avgDurationSec: avgSec, shortsViews90d: shorts90d, subscribers: subs });

  const [presetId, setPresetId] = useState(RPM_PRESETS[0].id);
  const [revViews, setRevViews] = useState(100000);
  const preset = RPM_PRESETS.find((p) => p.id === presetId) ?? RPM_PRESETS[0];
  const rev = calcRevenueEstimate(revViews, preset.low, preset.mid, preset.high);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-foreground">Engagement Rate</h2>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
              eng.tier === 'Viral'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : eng.tier === 'Strong'
                  ? 'bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300'
                  : eng.tier === 'Healthy'
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    : 'bg-secondary border-border text-muted-foreground'
            }`}
          >
            {eng.tier}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <NumField label="Views" value={engViews} onChange={setEngViews} />
          <NumField label="Likes" value={engLikes} onChange={setEngLikes} />
          <NumField label="Comments" value={engComments} onChange={setEngComments} />
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <MetricBox label="Total Rate" value={`${eng.rate.toFixed(2)}%`} accent="text-foreground" />
          <MetricBox label="Like Ratio" value={`${eng.likeRate.toFixed(2)}%`} />
          <MetricBox label="Comment Ratio" value={`${eng.commentRate.toFixed(2)}%`} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-foreground">Views → Revenue (Estimate)</h2>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">${preset.low}–${preset.high} per 1k views</span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Niche / Geography Preset</span>
            <Select ariaLabel="Revenue niche preset" value={presetId} onValueChange={setPresetId} options={RPM_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Monthly / Video Views</span>
              <span className="font-mono text-foreground">{revViews.toLocaleString()}</span>
            </div>
            <Slider ariaLabel="Views for revenue estimate" min={1000} max={preset.isShorts ? 5_000_000 : 1_000_000} step={preset.isShorts ? 10000 : 1000} value={revViews} onChange={setRevViews} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <MetricBox label="Low Est." value={`$${rev.low.toFixed(0)}`} />
          <MetricBox label="Mid Est." value={`$${rev.mid.toFixed(0)}`} accent="text-emerald-600 dark:text-emerald-400" />
          <MetricBox label="High Est." value={`$${rev.high.toFixed(0)}`} />
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          Rough estimate only — real earnings vary by viewer country, ad type, and watch time. For your exact numbers, drop your downloaded YouTube Studio report in <strong className="text-foreground">SEO &amp; Reports</strong>.
        </p>
      </section>

      <section className="lg:col-span-2 rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-foreground">Watch Time &amp; Monetization Progress</h2>
          </div>
          <div className="flex items-center gap-2">
            <EligibilityBadge label="Fan Funding (500 subs)" ok={wt.fanFundingEligible} />
            <EligibilityBadge label="Full Ad Revenue (1,000 subs)" ok={wt.fullYppEligible} />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <NumField label="Subscribers" value={subs} onChange={setSubs} />
          <NumField label="Long-form Views (12m)" value={wtViews} onChange={setWtViews} />
          <NumField label="Avg View Duration (sec)" value={avgSec} onChange={setAvgSec} />
          <NumField label="Shorts Views (90d)" value={shorts90d} onChange={setShorts90d} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <ProgressMeter label="Subscribers" value={`${subs.toLocaleString()} / 1,000`} pct={wt.pctSubs1000} color="bg-sky-500" />
          <ProgressMeter label="Public Watch Hours" value={`${Math.round(wt.watchHours).toLocaleString()} / 4,000 hrs`} pct={wt.pctHours4000} color="bg-emerald-500" />
          <ProgressMeter label="Shorts Views (90d)" value={`${(shorts90d / 1_000_000).toFixed(2)}M / 10.0M`} pct={wt.pctShorts10M} color="bg-fuchsia-500" />
        </div>
      </section>
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        value={String(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '');
          onChange(digits ? Number(digits) : 0);
        }}
        className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-xs text-foreground focus:outline-none focus:border-ring"
      />
    </label>
  );
}

function MetricBox({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-lg font-semibold tabular-nums mt-0.5 ${accent ?? 'text-foreground'}`}>{value}</div>
    </div>
  );
}

function ProgressMeter({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-secondary overflow-hidden border border-border">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[10px] text-muted-foreground text-right font-mono">{pct.toFixed(1)}%</div>
    </div>
  );
}

function EligibilityBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
        ok ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-secondary border-border text-muted-foreground'
      }`}
    >
      {ok && <CheckCircle2 className="w-3 h-3" />}
      {label}
    </span>
  );
}
