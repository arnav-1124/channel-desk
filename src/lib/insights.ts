import type { DiscoveredItem } from '@/lib/schemas';

export interface HashtagPurityReport {
  score: number; // 0-100
  label: 'Clean' | 'Mixed' | 'Confused';
  dominantCluster: string | null;
  clustersFound: Array<{ cluster: string; tags: string[] }>;
  warning: string | null;
}

const HASHTAG_CLUSTERS: Record<string, string[]> = {
  gaming: ['gaming', 'game', 'planetcoaster', 'waterpark', 'waterslide', 'rollercoaster', 'pov', 'simulation', 'gameplay', 'roblox', 'minecraft', 'gta'],
  devotional: ['bhajan', 'bhakti', 'god', 'hindugod', 'hindudeity', 'mantra', 'temple', 'spirituality', 'sprituality', 'aarti', 'devotional'],
  tech: ['iphone', 'android', 'tech', 'gadgets', 'ai', 'software', 'coding', 'app', 'laptop', 'review'],
  lifestyle: ['lifehacks', 'diy', 'fitness', 'food', 'recipe', 'vlog', 'travel', 'fashion', 'beauty'],
  stories: ['story', 'kahani', 'horror', 'mystery', 'thriller', 'animation', 'cartoon', 'hindi', 'moral'],
  trendspam: ['nobatidao', 'viral', 'fyp', 'trending', 'explore', 'reels', 'likeforlike', 'follow', 'fxyoeditz', 'flyxo'],
};

function classifyHashtag(tag: string): string {
  const clean = tag.toLowerCase().replace(/^#/, '');
  if (['shorts', 'short', 'shortsvideo', 'youtubeshorts', 'yt'].includes(clean)) return 'generic';
  for (const [cluster, terms] of Object.entries(HASHTAG_CLUSTERS)) {
    if (terms.some((t) => clean.includes(t))) return cluster;
  }
  return 'other';
}

/**
 * Checks whether a channel/video's hashtags point to one coherent topic cluster
 * or mix unrelated niches (which hurts Shorts seed-audience retention).
 */
export function analyzeHashtagPurity(items: DiscoveredItem[]): HashtagPurityReport {
  const counts = new Map<string, Set<string>>();
  let spamCount = 0;

  for (const it of items) {
    for (const raw of it.meta.hashtags) {
      const cluster = classifyHashtag(raw);
      if (cluster === 'generic') continue;
      if (cluster === 'trendspam') {
        spamCount += 1;
      }
      if (!counts.has(cluster)) counts.set(cluster, new Set());
      counts.get(cluster)!.add(raw.toLowerCase());
    }
  }

  const substantive = [...counts.entries()]
    .filter(([k]) => k !== 'other')
    .sort((a, b) => b[1].size - a[1].size);

  if (substantive.length === 0) {
    return {
      score: 100,
      label: 'Clean',
      dominantCluster: null,
      clustersFound: [],
      warning: null,
    };
  }

  const dominantCluster = substantive[0][0];
  const offTopic = substantive.slice(1).filter(([k]) => k !== dominantCluster);
  const penalty = offTopic.length * 22 + Math.min(30, spamCount * 2);
  const score = Math.max(10, Math.min(100, 100 - penalty));
  const label: HashtagPurityReport['label'] = score >= 80 ? 'Clean' : score >= 50 ? 'Mixed' : 'Confused';

  const warning =
    offTopic.length > 0
      ? `Mixed topics found (${[dominantCluster, ...offTopic.map(([k]) => k)].join(', ')}). Keep each channel tightly focused on one niche.`
      : spamCount >= 3
        ? 'Heavy trend-spam hashtags detected (like #nobatidao / #viral). Remove unrelated trend tags to protect test audiences.'
        : null;

  return {
    score,
    label,
    dominantCluster,
    clustersFound: substantive.map(([cluster, set]) => ({ cluster, tags: [...set].slice(0, 6) })),
    warning,
  };
}

export interface HourBucket {
  hour: string;
  count: number;
  avgViews: number;
  items: DiscoveredItem[];
}

export function buildPostingHourBuckets(items: DiscoveredItem[]): HourBucket[] {
  const map = new Map<number, DiscoveredItem[]>();
  for (const it of items) {
    // Use scheduledFor / uploadDate if it contains a time, otherwise fallback to updatedAt hour
    const stamp = it.meta.scheduledFor && it.meta.scheduledFor.includes('T') ? it.meta.scheduledFor : it.meta.updatedAt;
    if (!stamp) continue;
    const d = new Date(stamp);
    if (Number.isNaN(d.getTime())) continue;
    const h = d.getHours();
    if (!map.has(h)) map.set(h, []);
    map.get(h)!.push(it);
  }
  const rows: HourBucket[] = [];
  for (let h = 0; h < 24; h += 1) {
    const list = map.get(h) ?? [];
    if (list.length === 0) continue;
    const views = list.reduce((s, i) => s + (i.meta.viewCount ?? 0), 0);
    rows.push({
      hour: `${String(h).padStart(2, '0')}:00`,
      count: list.length,
      avgViews: Math.round(views / list.length),
      items: list,
    });
  }
  return rows;
}

export function computeTopKeywords(items: DiscoveredItem[], limit = 10): Array<{ word: string; count: number; items: DiscoveredItem[] }> {
  const STOP = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'was', 'are', 'have', 'not', 'but', 'into', 'one', 'all', 'shorts', 'short', 'video']);
  const map = new Map<string, DiscoveredItem[]>();
  for (const it of items) {
    const words = (it.meta.title || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP.has(w));
    const unique = new Set(words);
    for (const w of unique) {
      if (!map.has(w)) map.set(w, []);
      map.get(w)!.push(it);
    }
  }
  return [...map.entries()]
    .map(([word, list]) => ({ word, count: list.length, items: list }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function computeLikeRatePct(items: DiscoveredItem[]): number | null {
  let views = 0;
  let likes = 0;
  for (const it of items) {
    if (it.meta.viewCount && it.meta.viewCount > 0 && typeof it.meta.likeCount === 'number') {
      views += it.meta.viewCount;
      likes += it.meta.likeCount;
    }
  }
  if (views === 0) return null;
  return (likes / views) * 100;
}

export interface ChannelBenchmarkMetrics {
  count: number;
  totalViews: number;
  avgViews: number;
  likeRatePct: number | null;
  avgDurationSec: number | null;
  avgTitleLen: number;
  purityScore: number;
  topKeywords: string[];
}

export function computeBenchmarkMetrics(items: DiscoveredItem[]): ChannelBenchmarkMetrics {
  const withViews = items.filter((i) => typeof i.meta.viewCount === 'number' && i.meta.viewCount > 0);
  const totalViews = withViews.reduce((s, i) => s + (i.meta.viewCount ?? 0), 0);
  const withDur = items.filter((i) => typeof i.meta.durationSeconds === 'number' && i.meta.durationSeconds > 0);
  const avgDurationSec = withDur.length
    ? Math.round(withDur.reduce((s, i) => s + (i.meta.durationSeconds ?? 0), 0) / withDur.length)
    : null;
  const avgTitleLen = items.length
    ? Math.round(items.reduce((s, i) => s + (i.meta.title || i.slug).length, 0) / items.length)
    : 0;
  return {
    count: items.length,
    totalViews,
    avgViews: withViews.length ? Math.round(totalViews / withViews.length) : 0,
    likeRatePct: computeLikeRatePct(items),
    avgDurationSec,
    avgTitleLen,
    purityScore: analyzeHashtagPurity(items).score,
    topKeywords: computeTopKeywords(items, 5).map((k) => k.word),
  };
}
