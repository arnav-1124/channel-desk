import { countTagsChars, validateChapters } from './readiness';
import type { DiscoveredItem } from './schemas';

export interface RpmPreset {
  id: string;
  label: string;
  low: number;
  mid: number;
  high: number;
  isShorts?: boolean;
}

export const RPM_PRESETS: RpmPreset[] = [
  { id: 'hindi-stories', label: 'Hindi Stories / Entertainment', low: 0.4, mid: 1.1, high: 2.2 },
  { id: 'gaming-in', label: 'Gaming (India / Mixed)', low: 0.3, mid: 0.85, high: 1.8 },
  { id: 'tech-global', label: 'Tech & Software (Global)', low: 3.5, mid: 7.5, high: 14.0 },
  { id: 'finance-global', label: 'Finance / Business (Global)', low: 6.0, mid: 14.0, high: 26.0 },
  { id: 'shorts-in', label: 'YouTube Shorts (India)', low: 0.01, mid: 0.03, high: 0.07, isShorts: true },
  { id: 'shorts-global', label: 'YouTube Shorts (Tier-1)', low: 0.04, mid: 0.1, high: 0.22, isShorts: true },
];

export function calcEngagementRate(input: { views: number; likes: number; comments: number }) {
  const views = Math.max(0, input.views);
  const likes = Math.max(0, input.likes);
  const comments = Math.max(0, input.comments);
  const totalInteractions = likes + comments;
  const rate = views > 0 ? (totalInteractions / views) * 100 : 0;
  const likeRate = views > 0 ? (likes / views) * 100 : 0;
  const commentRate = views > 0 ? (comments / views) * 100 : 0;
  let tier: 'Low' | 'Healthy' | 'Strong' | 'Viral' = 'Low';
  if (rate >= 8) tier = 'Viral';
  else if (rate >= 5) tier = 'Strong';
  else if (rate >= 2.5) tier = 'Healthy';
  return { rate, likeRate, commentRate, totalInteractions, tier };
}

export function calcWatchTimeProgress(input: {
  views: number;
  avgDurationSec: number;
  shortsViews90d: number;
  subscribers: number;
}) {
  const watchHours = (Math.max(0, input.views) * Math.max(0, input.avgDurationSec)) / 3600;
  const shorts = Math.max(0, input.shortsViews90d);
  const subs = Math.max(0, input.subscribers);
  return {
    watchHours,
    pctSubs500: Math.min(100, (subs / 500) * 100),
    pctSubs1000: Math.min(100, (subs / 1000) * 100),
    pctHours3000: Math.min(100, (watchHours / 3000) * 100),
    pctHours4000: Math.min(100, (watchHours / 4000) * 100),
    pctShorts3M: Math.min(100, (shorts / 3_000_000) * 100),
    pctShorts10M: Math.min(100, (shorts / 10_000_000) * 100),
    fanFundingEligible: subs >= 500 && (watchHours >= 3000 || shorts >= 3_000_000),
    fullYppEligible: subs >= 1000 && (watchHours >= 4000 || shorts >= 10_000_000),
  };
}

export function calcRevenueEstimate(views: number, rpmLow: number, rpmMid: number, rpmHigh: number) {
  const safeViews = Math.max(0, views);
  const perK = safeViews / 1000;
  return {
    low: perK * Math.max(0, rpmLow),
    mid: perK * Math.max(0, rpmMid),
    high: perK * Math.max(0, rpmHigh),
  };
}

export interface SeoCheckRow {
  id: string;
  label: string;
  points: number;
  maxPoints: number;
  passed: boolean;
  hint: string;
}

export interface SeoScoreResult {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  rows: SeoCheckRow[];
}

export function scoreSeoMetadata(input: {
  kind: 'video' | 'short' | 'post';
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  hasThumbnail?: boolean;
  hasCaption?: boolean;
  hasScript?: boolean;
}): SeoScoreResult {
  const title = input.title.trim();
  const desc = input.description.trim();
  const tagChars = countTagsChars(input.tags);
  const isShort = input.kind === 'short';
  const rows: SeoCheckRow[] = [];

  const titleOptimal = isShort
    ? title.length >= 15 && title.length <= 70
    : title.length >= 35 && title.length <= 70;
  rows.push({
    id: 'title-length',
    label: 'Title length',
    points: titleOptimal ? 20 : title.length >= 10 && title.length <= 100 ? 10 : 0,
    maxPoints: 20,
    passed: titleOptimal,
    hint: titleOptimal ? `${title.length} chars (optimal)` : `${title.length} chars (aim for ${isShort ? '15–70' : '35–70'})`,
  });

  const descLenOk = isShort ? desc.length >= 40 : desc.length >= 180;
  rows.push({
    id: 'description',
    label: 'Description depth',
    points: descLenOk ? 20 : desc.length >= 30 ? 10 : 0,
    maxPoints: 20,
    passed: descLenOk,
    hint: descLenOk ? `${desc.length} chars` : `${desc.length} chars (aim for ${isShort ? '40+' : '180+'})`,
  });

  const chResult = validateChapters(desc);
  const chaptersOk = isShort ? true : chResult.chapters.length >= 3 && chResult.issues.length === 0;
  rows.push({
    id: 'chapters',
    label: 'Chapters (00:00+)',
    points: chaptersOk ? 15 : 0,
    maxPoints: 15,
    passed: chaptersOk,
    hint: isShort
      ? 'Optional for Shorts'
      : chaptersOk
        ? `${chResult.chapters.length} valid chapters`
        : chResult.issues[0] ?? 'Add 3+ timestamps starting at 00:00',
  });

  const tagsOk = input.tags.length >= 5 && tagChars <= 500;
  rows.push({
    id: 'tags',
    label: 'Tags coverage',
    points: tagsOk ? 15 : input.tags.length >= 1 && tagChars <= 500 ? 8 : 0,
    maxPoints: 15,
    passed: tagsOk,
    hint: `${input.tags.length} tags · ${tagChars}/500 chars`,
  });

  const hashOk = input.hashtags.length >= 1 && input.hashtags.length <= 5;
  rows.push({
    id: 'hashtags',
    label: 'Hashtags (1–5)',
    points: hashOk ? 10 : 0,
    maxPoints: 10,
    passed: hashOk,
    hint: hashOk ? `${input.hashtags.length} hashtag(s)` : `${input.hashtags.length} hashtags (recommended 1–5)`,
  });

  const thumbOk = Boolean(input.hasThumbnail);
  rows.push({
    id: 'thumbnail',
    label: 'Thumbnail ready',
    points: input.kind === 'post' || thumbOk ? 10 : 0,
    maxPoints: 10,
    passed: input.kind === 'post' || thumbOk,
    hint: input.kind === 'post' ? 'Not required for Posts' : thumbOk ? 'Image detected' : 'Missing thumbnail image',
  });

  const scriptCapOk = input.kind === 'post' ? Boolean(input.hasScript) : Boolean(input.hasCaption || isShort);
  rows.push({
    id: 'captions',
    label: isShort ? 'Script / Caption' : 'SRT Captions',
    points: scriptCapOk ? 10 : 0,
    maxPoints: 10,
    passed: scriptCapOk,
    hint: scriptCapOk ? 'Ready' : 'Add captions.srt for accessibility & SEO',
  });

  const score = Math.min(100, rows.reduce((s, r) => s + r.points, 0));
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
  return { score, grade, rows };
}

export function scoreWorkspaceItem(item: DiscoveredItem): SeoScoreResult {
  return scoreSeoMetadata({
    kind: item.kind,
    title: item.meta.title,
    description: item.meta.description,
    tags: item.meta.tags,
    hashtags: item.meta.hashtags,
    hasThumbnail: item.assets.some((a) => a.kind === 'thumbnail'),
    hasCaption: item.assets.some((a) => a.kind === 'caption'),
    hasScript: item.assets.some((a) => a.kind === 'script'),
  });
}

export interface PolicyHit {
  term: string;
  category: string;
  severity: 'warn' | 'high';
  note: string;
}

const POLICY_PATTERNS: Array<{ re: RegExp; category: string; severity: 'warn' | 'high'; note: string }> = [
  { re: /\b(suicide|self[- ]harm|kill yourself)\b/i, category: 'Self-harm', severity: 'high', note: 'High demonetization / safety risk; avoid graphic phrasing.' },
  { re: /\b(bloodbath|beheading|gore|dismember|mutilate)\b/i, category: 'Graphic violence', severity: 'high', note: 'Advertiser-unfriendly graphic violence terms.' },
  { re: /\b(cocaine|heroin|meth|weed tutorial|buy drugs)\b/i, category: 'Controlled substances', severity: 'high', note: 'Drug promotion/instruction may trigger limited ads.' },
  { re: /\b(hack account|crack software|pirated|free license key|keygen)\b/i, category: 'Harmful / illegal acts', severity: 'warn', note: 'May trigger policy strikes or age/ad limits.' },
  { re: /\b(blood|murder|dead body|ghost kill|khoon|hatya|lash)\b/i, category: 'Horror / sensitive', severity: 'warn', note: 'Keep soft-horror framing clear; avoid graphic detail in first 30s & title.' },
  { re: /\b(free money|guaranteed profit|get rich quick|100% win)\b/i, category: 'Misleading claims', severity: 'warn', note: 'Can flag spam/deceptive metadata review.' },
  { re: /\b(wtf|bastard|idiot|stupid clickbait)\b/i, category: 'Profanity / tone', severity: 'warn', note: 'Strong profanity in title/opening lowers ad suitability.' },
];

/** Local advertiser-suitability pre-flight check (NOT official YouTube status). */
export function checkPolicyRisk(text: string): PolicyHit[] {
  const hits: PolicyHit[] = [];
  for (const p of POLICY_PATTERNS) {
    const m = text.match(p.re);
    if (m) {
      hits.push({ term: m[0], category: p.category, severity: p.severity, note: p.note });
    }
  }
  return hits;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

export function buildTimestampUrl(videoInput: string, totalSeconds: number): string | null {
  const id = extractYouTubeVideoId(videoInput);
  if (!id) return null;
  const s = Math.max(0, Math.floor(totalSeconds));
  return `https://www.youtube.com/watch?v=${id}&t=${s}s`;
}

export function buildEmbedCode(
  videoInput: string,
  opts: { width: number; height: number; startSec?: number; privacyEnhanced?: boolean; autoplay?: boolean },
): string | null {
  const id = extractYouTubeVideoId(videoInput);
  if (!id) return null;
  const host = opts.privacyEnhanced !== false ? 'www.youtube-nocookie.com' : 'www.youtube.com';
  const params = new URLSearchParams();
  if (opts.startSec && opts.startSec > 0) params.set('start', String(Math.floor(opts.startSec)));
  if (opts.autoplay) params.set('autoplay', '1');
  const qs = params.toString() ? `?${params.toString()}` : '';
  return `<iframe width="${opts.width}" height="${opts.height}" src="https://${host}/embed/${id}${qs}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
}

export function buildRssUrl(input: string): { url: string; kind: 'channel' | 'playlist' } | null {
  const clean = input.trim();
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(clean)) {
    return { kind: 'channel', url: `https://www.youtube.com/feeds/videos.xml?channel_id=${clean}` };
  }
  if (/^(PL|UU|FL|OL)[A-Za-z0-9_-]{10,}$/.test(clean)) {
    return { kind: 'playlist', url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${clean}` };
  }
  return null;
}

export function buildApaCitation(input: {
  channel: string;
  date: string;
  title: string;
  url: string;
}): string {
  const channel = input.channel.trim() || 'Channel Name';
  const title = input.title.trim() || 'Video title';
  const url = input.url.trim() || 'https://www.youtube.com/watch?v=...';
  const d = input.date.trim() ? new Date(`${input.date}T00:00:00`) : null;
  const formattedDate =
    d && !Number.isNaN(d.getTime())
      ? `${d.getFullYear()}, ${d.toLocaleString('en-US', { month: 'long' })} ${d.getDate()}`
      : 'n.d.';
  return `${channel}. (${formattedDate}). ${title} [Video]. YouTube. ${url}`;
}

export interface StudioCsvSummary {
  rowCount: number;
  totalViews: number;
  totalWatchHours: number;
  totalSubscribers: number;
  totalRevenue: number | null;
  avgRpm: number | null;
  avgCtr: number | null;
  topRows: Array<{ label: string; views: number; watchHours: number; revenue: number | null }>;
  detectedColumns: string[];
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[$,₹€£%,\s]/g, '');
  if (!cleaned || cleaned === '—' || cleaned === '-') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Parses exported YouTube Studio Analytics CSV files completely offline. */
export function parseStudioCsv(text: string): StudioCsvSummary | null {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) return null;

  const headers = splitCsvLine(lines[0]);
  const lower = headers.map((h) => h.toLowerCase());
  const findCol = (...patterns: string[]) => lower.findIndex((h) => patterns.some((p) => h.includes(p)));

  const labelIdx = findCol('video title', 'content', 'date', 'title');
  const viewsIdx = findCol('views');
  const hoursIdx = findCol('watch time (hours)', 'watch time');
  const subsIdx = findCol('subscribers');
  const revIdx = findCol('estimated revenue', 'revenue');
  const rpmIdx = findCol('rpm');
  const ctrIdx = findCol('click-through rate', 'ctr');

  if (viewsIdx === -1 && hoursIdx === -1 && revIdx === -1) return null;

  let totalViews = 0;
  let totalWatchHours = 0;
  let totalSubscribers = 0;
  let revenueSum = 0;
  let hasRevenue = false;
  let rpmSum = 0;
  let rpmCount = 0;
  let ctrSum = 0;
  let ctrCount = 0;
  const rows: StudioCsvSummary['topRows'] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const label = (labelIdx >= 0 ? cols[labelIdx] : cols[0]) || `Row ${i}`;
    // Skip YouTube Studio's summary "Total" row to prevent double-counting
    if (label.toLowerCase() === 'total') continue;

    const views = viewsIdx >= 0 ? parseNum(cols[viewsIdx]) ?? 0 : 0;
    const hours = hoursIdx >= 0 ? parseNum(cols[hoursIdx]) ?? 0 : 0;
    const subs = subsIdx >= 0 ? parseNum(cols[subsIdx]) ?? 0 : 0;
    const rev = revIdx >= 0 ? parseNum(cols[revIdx]) : null;
    const rpm = rpmIdx >= 0 ? parseNum(cols[rpmIdx]) : null;
    const ctr = ctrIdx >= 0 ? parseNum(cols[ctrIdx]) : null;

    totalViews += views;
    totalWatchHours += hours;
    totalSubscribers += subs;
    if (rev !== null) {
      revenueSum += rev;
      hasRevenue = true;
    }
    if (rpm !== null) {
      rpmSum += rpm;
      rpmCount += 1;
    }
    if (ctr !== null) {
      ctrSum += ctr;
      ctrCount += 1;
    }
    rows.push({ label, views, watchHours: hours, revenue: rev });
  }

  rows.sort((a, b) => b.views - a.views);
  const computedRpm = hasRevenue && totalViews > 0 ? (revenueSum / totalViews) * 1000 : null;

  return {
    rowCount: rows.length,
    totalViews,
    totalWatchHours,
    totalSubscribers,
    totalRevenue: hasRevenue ? revenueSum : null,
    avgRpm: rpmCount > 0 ? rpmSum / rpmCount : computedRpm,
    avgCtr: ctrCount > 0 ? ctrSum / ctrCount : null,
    topRows: rows.slice(0, 8),
    detectedColumns: headers.filter(Boolean),
  };
}
