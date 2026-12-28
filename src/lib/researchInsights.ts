import type { ChannelStatsSnapshot, DiscoveredItem } from '@/lib/schemas';

export interface OutlierVideo {
  item: DiscoveredItem;
  views: number;
  channelMedian: number;
  multiplier: number;
  tier: 'Breakout' | 'Strong' | 'Above Avg';
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Finds outlier videos performing well above their own channel's median views.
 * Uses median (not mean) so one mega-viral hit doesn't hide other strong performers.
 */
export function findOutlierVideos(
  items: DiscoveredItem[],
  minMultiplier = 2.0,
  limit = 10,
): OutlierVideo[] {
  const byChannel = new Map<string, DiscoveredItem[]>();
  for (const it of items) {
    if (typeof it.meta.viewCount !== 'number' || it.meta.viewCount <= 0) continue;
    const list = byChannel.get(it.channelSlug) ?? [];
    list.push(it);
    byChannel.set(it.channelSlug, list);
  }

  const outliers: OutlierVideo[] = [];
  for (const list of byChannel.values()) {
    if (list.length < 3) continue;
    const med = median(list.map((i) => i.meta.viewCount ?? 0));
    if (med <= 0) continue;
    for (const item of list) {
      const views = item.meta.viewCount ?? 0;
      const mult = views / med;
      if (mult >= minMultiplier) {
        const tier: OutlierVideo['tier'] = mult >= 5 ? 'Breakout' : mult >= 3 ? 'Strong' : 'Above Avg';
        outliers.push({ item, views, channelMedian: Math.round(med), multiplier: mult, tier });
      }
    }
  }

  return outliers.sort((a, b) => b.multiplier - a.multiplier).slice(0, limit);
}

export interface SnapshotDeltaReport {
  series: Array<ChannelStatsSnapshot & { subDelta: number | null; itemsDelta: number | null }>;
  totalSubDelta: number | null;
  totalItemsDelta: number | null;
  daysSpan: number;
  subsPerDay: number | null;
}

export function computeSnapshotDeltas(history: ChannelStatsSnapshot[]): SnapshotDeltaReport {
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const series = sorted.map((snap, idx) => {
    if (idx === 0) return { ...snap, subDelta: null, itemsDelta: null };
    const prev = sorted[idx - 1];
    const subDelta =
      typeof snap.subscriberCount === 'number' && typeof prev.subscriberCount === 'number'
        ? snap.subscriberCount - prev.subscriberCount
        : null;
    const itemsDelta = snap.itemsCount - prev.itemsCount;
    return { ...snap, subDelta, itemsDelta };
  });

  if (sorted.length < 2) {
    return { series, totalSubDelta: null, totalItemsDelta: null, daysSpan: 0, subsPerDay: null };
  }
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const msSpan = Date.parse(last.date) - Date.parse(first.date);
  const daysSpan = Number.isFinite(msSpan) && msSpan > 0 ? Math.max(1, Math.round(msSpan / 86_400_000)) : 0;
  const totalSubDelta =
    typeof last.subscriberCount === 'number' && typeof first.subscriberCount === 'number'
      ? last.subscriberCount - first.subscriberCount
      : null;
  const totalItemsDelta = last.itemsCount - first.itemsCount;
  const subsPerDay = totalSubDelta !== null && daysSpan > 0 ? totalSubDelta / daysSpan : null;

  return { series, totalSubDelta, totalItemsDelta, daysSpan, subsPerDay };
}

export interface UploadCadenceReport {
  datedCount: number;
  uploadsPerWeek: number | null;
  latestDate: string | null;
  daysSinceLatest: number | null;
}

export function computeUploadCadence(items: DiscoveredItem[], nowMs = Date.now()): UploadCadenceReport {
  const stamps = items
    .map((i) => i.meta.scheduledFor)
    .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d))
    .map((d) => ({ iso: d.slice(0, 10), ms: Date.parse(d.slice(0, 10)) }))
    .filter((x) => Number.isFinite(x.ms))
    .sort((a, b) => a.ms - b.ms);

  if (stamps.length === 0) {
    return { datedCount: 0, uploadsPerWeek: null, latestDate: null, daysSinceLatest: null };
  }
  const latest = stamps[stamps.length - 1];
  const daysSinceLatest = Math.max(0, Math.round((nowMs - latest.ms) / 86_400_000));
  if (stamps.length < 2) {
    return { datedCount: 1, uploadsPerWeek: null, latestDate: latest.iso, daysSinceLatest };
  }
  const spanDays = Math.max(7, (latest.ms - stamps[0].ms) / 86_400_000);
  const uploadsPerWeek = (stamps.length / spanDays) * 7;
  return {
    datedCount: stamps.length,
    uploadsPerWeek: Number(uploadsPerWeek.toFixed(1)),
    latestDate: latest.iso,
    daysSinceLatest,
  };
}
