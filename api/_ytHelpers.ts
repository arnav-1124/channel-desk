export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
export const YT_HEADERS = {
  'User-Agent': UA,
  'Accept-Language': 'en-US,en;q=0.9',
  'Cookie': 'SOCS=CAI',
};

export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function normalizeChannelUrl(input: string): string | null {
  const s = input.trim();
  if (/^@[A-Za-z0-9._-]+$/.test(s)) return `https://www.youtube.com/${s}`;
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(s)) return `https://www.youtube.com/channel/${s}`;
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`);
    if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return null;
    if (u.pathname === '/' || u.pathname === '/watch' || u.pathname.startsWith('/shorts/')) return null;
    return `https://www.youtube.com${u.pathname}`;
  } catch {
    return null;
  }
}

export function extractBalancedJson(html: string, marker: string): Record<string, unknown> | null {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i += 1) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1)) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export function asObj(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

export function asStr(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function parseChannelCounts(html: string): { subscriberText: string | null; videoCountText: string | null } {
  const accMatch = html.match(/"accessibilityLabel":"([\d.,]+\s*(?:thousand|million|billion|[KMB])?\s*subscribers?)(?:,\s*([\d.,]+\s*(?:thousand|million|billion|[KMB])?\s*videos?))?"/i);
  const accSub = accMatch?.[1]?.trim() ?? null;
  const accVid = accMatch?.[2]?.trim() ?? null;
  const modernSub = html.match(/"content":"([\d.,]+\s*(?:thousand|million|billion|[KMB])?\s*subscribers?)"/i)?.[1] ?? null;
  const modernVid = html.match(/"content":"([\d.,]+\s*(?:thousand|million|billion|[KMB])?\s*videos?)"/i)?.[1] ?? null;
  const legacySub = html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/)?.[1] ?? null;
  const legacyVid = html.match(/"videosCountText":\{"runs":\[\{"text":"([^"]+)"/)?.[1] ?? null;
  return {
    subscriberText: accSub || modernSub || legacySub,
    videoCountText: accVid || modernVid || legacyVid,
  };
}

export function parseSubCountApprox(text: string | null): number | null {
  if (!text) return null;
  const m = text.match(/([\d.,]+)\s*(thousand|million|billion|[KMB])?/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] ?? '').toLowerCase();
  if (unit === 'k' || unit === 'thousand') return Math.round(n * 1_000);
  if (unit === 'm' || unit === 'million') return Math.round(n * 1_000_000);
  if (unit === 'b' || unit === 'billion') return Math.round(n * 1_000_000_000);
  return Math.round(n);
}

export function extractVideoIdsFromChannelHtml(html: string, limit = 5, preferVideoRenderer = true): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (preferVideoRenderer) {
    for (const m of html.matchAll(/"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g)) {
      const id = m[1];
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
        if (out.length >= limit) return out;
      }
    }
    if (out.length > 0) return out;
  }
  for (const m of html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)) {
    const id = m[1];
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function hasRealJoinClue(data: Record<string, unknown> | null): boolean {
  if (!data) return false;
  const s = JSON.stringify(data);
  return /"sponsorButton"|"sponsorshipsOfferTeaserRenderer"|"Join this channel"|"url":"\/channel\/[^"]+\/join"/i.test(s);
}

export function hasRealThanksClue(data: Record<string, unknown> | null): boolean {
  if (!data) return false;
  const s = JSON.stringify(data);
  return /"MONEY_HEART"|"SUPER_THANKS"|"label":"Thanks"|"text":"Thanks"/i.test(s);
}

export function analyzeVideoMonetization(
  player: Record<string, unknown> | null,
  watchData: Record<string, unknown> | null,
) {
  const rc = asObj(player?.responseContext);
  const tracking = Array.isArray(rc?.serviceTrackingParams) ? rc.serviceTrackingParams : [];
  const hasYtAdOne = tracking.some((entry) => {
    const params = asObj(entry)?.params;
    return Array.isArray(params) && params.some((p) => {
      const po = asObj(p);
      return po?.key === 'yt_ad' && po?.value === '1';
    });
  });
  const adPlacementsCount = Array.isArray(player?.adPlacements) ? player.adPlacements.length : 0;
  const adSlotsCount = Array.isArray(player?.adSlots) ? player.adSlots.length : 0;
  const hasPlayerAds = Array.isArray(player?.playerAds) && player.playerAds.length > 0;
  const hasPaidPromo = Boolean(player?.paidContentOverlay);

  const hasJoin = hasRealJoinClue(watchData);
  const hasSuperThanks = hasRealThanksClue(watchData);
  const hasAdSlots = hasYtAdOne || adPlacementsCount > 0 || adSlotsCount > 0 || hasPlayerAds;

  const strongSignals: string[] = [];
  const weakSignals: string[] = [];
  if (hasJoin) strongSignals.push('Channel Memberships (Join button) detected — requires active YPP');
  if (hasSuperThanks) strongSignals.push('Super Thanks button detected — requires active YPP');
  if (hasYtAdOne) weakSignals.push('yt_ad = "1" active ad flag found inside player tracking data');
  if (adPlacementsCount > 0) weakSignals.push(`${adPlacementsCount} adPlacements slot(s) served in player response`);
  if (adSlotsCount > 0) weakSignals.push(`${adSlotsCount} adSlots block(s) served in player response`);
  if (hasPlayerAds) weakSignals.push('playerAds block present in player response');
  if (hasPaidPromo) weakSignals.push('Paid promotion badge set by creator (brand deal, separate from AdSense YPP)');

  return { hasJoin, hasSuperThanks, hasYtAdOne, hasAdSlots, strongSignals, weakSignals };
}
