import { extractYouTubeVideoId } from './tools';

export interface TitleCheckRow {
  id: string;
  label: string;
  points: number;
  maxPoints: number;
  passed: boolean;
  note: string;
}

const POWER_WORDS = /\b(secret|mistakes?|ultimate|complete|tested|honest|proven|truth|never|stop|why|how|best|worst|hidden|fast|easy|step[- ]by[- ]step|real|worth|free|new|fix)\b/i;

export function analyzeTitle(raw: string): {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  charCount: number;
  mobilePreview: string;
  rows: TitleCheckRow[];
} {
  const title = raw.trim();
  const charCount = title.length;
  const mobilePreview = charCount > 55 ? `${title.slice(0, 52).trimEnd()}...` : title;
  const words = title.split(/\s+/).filter(Boolean);
  const letters = title.replace(/[^A-Za-z]/g, '');
  const upperRatio = letters.length > 0 ? title.replace(/[^A-Z]/g, '').length / letters.length : 0;
  const hasNumber = /\d/.test(title);
  const hasPower = POWER_WORDS.test(title);
  const hasBrackets = /[\[\(].+[\]\)]/.test(title);
  const lenOk = charCount >= 40 && charCount <= 68;
  const wordOk = words.length >= 6 && words.length <= 13;
  const capsOk = charCount > 0 && upperRatio <= 0.35;

  const rows: TitleCheckRow[] = [
    {
      id: 'length',
      label: 'Optimal length (40–68 chars)',
      points: lenOk ? 25 : charCount >= 25 && charCount <= 85 ? 12 : 0,
      maxPoints: 25,
      passed: lenOk,
      note: lenOk ? `${charCount} chars fits cleanly` : `${charCount} chars (aim for 40–68)`,
    },
    {
      id: 'words',
      label: 'Scannable word count (6–13)',
      points: wordOk ? 15 : words.length >= 4 && words.length <= 16 ? 8 : 0,
      maxPoints: 15,
      passed: wordOk,
      note: `${words.length} word(s)`,
    },
    {
      id: 'power',
      label: 'Curiosity / clarity word',
      points: hasPower ? 20 : 0,
      maxPoints: 20,
      passed: hasPower,
      note: hasPower ? 'Strong trigger word detected' : 'Try why/how/tested/mistake/real/best',
    },
    {
      id: 'number',
      label: 'Specific number or stat',
      points: hasNumber ? 15 : 0,
      maxPoints: 15,
      passed: hasNumber,
      note: hasNumber ? 'Contains a concrete number' : 'Numbers (e.g. 5, 30 days, 2026) boost clarity',
    },
    {
      id: 'brackets',
      label: 'Context bracket (optional boost)',
      points: hasBrackets ? 10 : 0,
      maxPoints: 10,
      passed: hasBrackets,
      note: hasBrackets ? 'Includes [tag] or (context)' : 'Add e.g. [Free] or (2026 Test)',
    },
    {
      id: 'caps',
      label: 'Balanced capitalization',
      points: capsOk ? 15 : 0,
      maxPoints: 15,
      passed: capsOk,
      note: capsOk ? 'Readable casing' : 'Too many ALL-CAPS letters (feels spammy)',
    },
  ];

  const score = Math.min(100, rows.reduce((s, r) => s + r.points, 0));
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
  return { score, grade, charCount, mobilePreview, rows };
}

export function buildSubscribeLink(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (/^@[A-Za-z0-9._-]+$/.test(s)) return `https://www.youtube.com/${s}?sub_confirmation=1`;
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(s)) return `https://www.youtube.com/channel/${s}?sub_confirmation=1`;
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`);
    if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return null;
    const path = u.pathname.replace(/\/+$/, '');
    if (!path || path === '/watch' || path.startsWith('/shorts/')) return null;
    return `https://www.youtube.com${path}?sub_confirmation=1`;
  } catch {
    return null;
  }
}

export function cleanYouTubeShareUrl(input: string): { shortUrl: string; cleanWatchUrl: string; videoId: string } | null {
  const id = extractYouTubeVideoId(input);
  if (!id) return null;
  return {
    videoId: id,
    shortUrl: `https://youtu.be/${id}`,
    cleanWatchUrl: `https://www.youtube.com/watch?v=${id}`,
  };
}

export function solveAspectDimension(
  known: 'width' | 'height',
  value: number,
  ratioW: number,
  ratioH: number,
): { width: number; height: number } {
  const safeVal = Math.max(1, Math.round(value));
  const rw = Math.max(1, ratioW);
  const rh = Math.max(1, ratioH);
  if (known === 'width') {
    return { width: safeVal, height: Math.max(1, Math.round((safeVal * rh) / rw)) };
  }
  return { width: Math.max(1, Math.round((safeVal * rw) / rh)), height: safeVal };
}
