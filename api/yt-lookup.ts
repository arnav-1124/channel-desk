/**
 * Lightweight Vercel Serverless Function (`/api/yt-lookup`).
 * Fetches ONLY public YouTube metadata (zero OAuth, zero cookies, zero storage).
 * Edge-cached for 5 min (`s-maxage=300`) for ultra-fast repeat lookups.
 *
 * Supported query params:
 *   - ?mode=video&target=<url-or-11char-id>
 *   - ?mode=channel&target=<@handle-or-channel-url-or-UCid>
 *   - ?mode=monetize&target=<video-url-OR-@handle-OR-channel-url>
 *   - ?mode=suggest&target=<query>
 *   - ?mode=dislike&target=<url-or-11char-id>
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const YT_HEADERS = {
  'User-Agent': UA,
  'Accept-Language': 'en-US,en;q=0.9',
  'Cookie': 'SOCS=CAI',
};

function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function normalizeChannelUrl(input: string): string | null {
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

function extractBalancedJson(html: string, marker: string): Record<string, unknown> | null {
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

function asObj(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

function asStr(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function parseChannelCounts(html: string): { subscriberText: string | null; videoCountText: string | null } {
  // Current YouTube pageHeaderViewModel / contentMetadataViewModel format:
  // "accessibilityLabel":"11.7 thousand subscribers, 62 videos"
  // "accessibilityLabel":"46.9 million subscribers, 1.7K videos"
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

function parseSubCountApprox(text: string | null): number | null {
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

function extractVideoIdsFromChannelHtml(html: string, limit = 3): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  // Prefer long-form grid videoRenderer IDs first (Shorts don't expose yt_ad=1 reliably)
  for (const m of html.matchAll(/"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g)) {
    const id = m[1];
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= limit) return out;
    }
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

function hasRealJoinClue(data: Record<string, unknown> | null): boolean {
  if (!data) return false;
  const s = JSON.stringify(data);
  // Search ONLY inside parsed ytInitialData JSON — never raw HTML, which always contains tracker strings like "eventLabel":"sponsorshipsoffer".
  return /"sponsorButton"|"sponsorshipsOfferTeaserRenderer"|"Join this channel"|"url":"\/channel\/[^"]+\/join"/i.test(s);
}

function hasRealThanksClue(data: Record<string, unknown> | null): boolean {
  if (!data) return false;
  const s = JSON.stringify(data);
  return /"MONEY_HEART"|"SUPER_THANKS"|"label":"Thanks"|"text":"Thanks"/i.test(s);
}

function analyzeVideoMonetization(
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

async function fetchRssVideoIds(channelId: string, limit = 3): Promise<string[]> {
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
      headers: { 'User-Agent': UA },
    });
    if (!r.ok) return [];
    const xml = await r.text();
    return Array.from(xml.matchAll(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/g))
      .map((m) => m[1])
      .slice(0, limit);
  } catch {
    return [];
  }
}

async function fetchVideoPage(vid: string) {
  const r = await fetch(`https://www.youtube.com/watch?v=${vid}&hl=en`, { headers: YT_HEADERS });
  if (!r.ok) throw new Error('Could not read YouTube watch page.');
  const html = await r.text();
  let player = extractBalancedJson(html, 'ytInitialPlayerResponse = ');
  const watchData = extractBalancedJson(html, 'ytInitialData = ');
  if (!asObj(player?.videoDetails)) {
    // Fallback to YouTube Innertube player endpoint for metadata when watch HTML omits player response on cloud IPs
    try {
      const ir = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: { ...YT_HEADERS, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: vid,
          context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'US' } },
        }),
      });
      if (ir.ok) {
        const ip = (await ir.json()) as Record<string, unknown>;
        if (asObj(ip?.videoDetails)) player = ip;
      }
    } catch { /* ignore fallback error */ }
  }
  return { html, player, watchData };
}

async function fetchChannelPage(url: string) {
  const r = await fetch(`${url}?hl=en`, { headers: YT_HEADERS });
  if (!r.ok) throw new Error('Could not read YouTube channel page.');
  const html = await r.text();
  const data = extractBalancedJson(html, 'ytInitialData = ');
  const meta = asObj(asObj(data?.metadata)?.channelMetadataRenderer);
  const channelId = asStr(meta?.externalId);
  if (!channelId) throw new Error('Public channel metadata not found.');
  const kwRaw = asStr(meta?.keywords);
  const keywords = kwRaw.match(/"[^"]+"|\S+/g)?.map((k) => k.replace(/^"|"$/g, '')) ?? [];
  const thumbs = asObj(meta?.avatar)?.thumbnails;
  const avatarUrl = Array.isArray(thumbs) && thumbs.length > 0 ? asStr(asObj(thumbs[thumbs.length - 1])?.url) : '';
  const { subscriberText, videoCountText } = parseChannelCounts(html);
  const hasMembership = hasRealJoinClue(data);

  let recentVideoIds: string[] = [];
  try {
    const vr = await fetch(`${url.replace(/\/+$/, '')}/videos?hl=en`, { headers: YT_HEADERS });
    if (vr.ok) {
      const vhtml = await vr.text();
      recentVideoIds = extractVideoIdsFromChannelHtml(vhtml, 5);
    }
  } catch { /* fallback to home page HTML below */ }
  if (recentVideoIds.length === 0) {
    recentVideoIds = extractVideoIdsFromChannelHtml(html, 5);
  }

  return {
    channelId,
    name: asStr(meta?.title),
    vanityUrl: asStr(meta?.vanityChannelUrl || meta?.channelUrl),
    description: asStr(meta?.description),
    keywords,
    avatarUrl,
    subscriberText,
    videoCountText,
    hasMembership,
    recentVideoIds,
    rssUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  };
}

function sendJson(
  res: { status(code: number): { setHeader(k: string, v: string): void; json(body: unknown): void }; setHeader(k: string, v: string): void },
  code: number,
  body: unknown,
  cache = false,
) {
  if (cache) res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(code).json(body);
}

export default async function handler(
  req: { method?: string; query?: Record<string, string | string[] | undefined> },
  res: { status(code: number): { setHeader(k: string, v: string): void; json(body: unknown): void }; setHeader(k: string, v: string): void },
) {
  if (req.method && req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Only GET requests are supported.' });
  }
  const rawMode = Array.isArray(req.query?.mode) ? req.query?.mode[0] : req.query?.mode;
  const rawTarget = Array.isArray(req.query?.target) ? req.query?.target[0] : req.query?.target;
  const mode = (rawMode ?? '').trim();
  const target = (rawTarget ?? '').trim();

  if (!target) {
    return sendJson(res, 400, { error: 'Paste a YouTube video link, @handle, or channel link first.' });
  }

  try {
    if (mode === 'suggest') {
      if (target.length < 2) return sendJson(res, 200, { suggestions: [] }, true);
      const r = await fetch(`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(target)}`, {
        headers: { 'User-Agent': UA },
      });
      if (!r.ok) return sendJson(res, 502, { error: 'Suggestion service returned an error.' });
      const arr = (await r.json()) as unknown[];
      const suggestions = Array.isArray(arr[1]) ? arr[1].filter((x): x is string => typeof x === 'string').slice(0, 15) : [];
      return sendJson(res, 200, { suggestions }, true);
    }

    if (mode === 'dislike') {
      const vid = extractVideoId(target);
      if (!vid) return sendJson(res, 400, { error: 'Enter a valid YouTube video URL, Short link, or 11-character ID.' });
      const r = await fetch(`https://returnyoutubedislikeapi.com/votes?videoId=${vid}`, { headers: { 'User-Agent': UA } });
      if (!r.ok) return sendJson(res, 502, { error: 'Dislike estimator service returned an error.' });
      const d = (await r.json()) as Record<string, unknown>;
      return sendJson(res, 200, {
        id: vid,
        likes: Number(d.likes ?? 0),
        dislikes: Number(d.dislikes ?? 0),
        rating: Number(d.rating ?? 0),
        viewCount: Number(d.viewCount ?? 0),
      }, true);
    }

    if (mode === 'video') {
      const vid = extractVideoId(target);
      if (!vid) return sendJson(res, 400, { error: 'Enter a valid YouTube video URL, Short link, or 11-character ID.' });
      const { player, watchData } = await fetchVideoPage(vid);
      const vd = asObj(player?.videoDetails);
      const mf = asObj(asObj(player?.microformat)?.playerMicroformatRenderer);
      if (!vd) return sendJson(res, 404, { error: 'Public video data not found (video may be private or removed).' });

      const sig = analyzeVideoMonetization(player, watchData);
      const desc = asStr(vd.shortDescription);
      const hashtags = Array.from(new Set((desc.match(/#[\p{L}\p{N}_]+/gu) ?? []).slice(0, 20)));
      const channelId = asStr(vd.channelId);

      return sendJson(res, 200, {
        id: vid,
        title: asStr(vd.title),
        channelName: asStr(vd.author),
        channelId,
        viewCount: Number(vd.viewCount ?? 0),
        durationSeconds: Number(vd.lengthSeconds ?? 0),
        publishDate: asStr(mf?.publishDate || mf?.uploadDate),
        category: asStr(mf?.category),
        isFamilySafe: mf?.isFamilySafe ?? null,
        isLive: Boolean(vd.isLiveContent),
        keywords: Array.isArray(vd.keywords) ? vd.keywords.filter((k): k is string => typeof k === 'string') : [],
        description: desc,
        hashtags,
        monetizationSignal: {
          detected: sig.strongSignals.length > 0 || sig.hasAdSlots,
          confidence: sig.strongSignals.length > 0 ? 'Strong YPP Signal' : sig.hasAdSlots ? 'Weak Ad-Only Signal' : 'Unclear',
          evidence: [...sig.strongSignals, ...sig.weakSignals],
        },
        thumbnails: [
          { label: 'MaxRes (1280×720)', url: `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg` },
          { label: 'SD (640×480)', url: `https://i.ytimg.com/vi/${vid}/sddefault.jpg` },
          { label: 'HQ (480×360)', url: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` },
          { label: 'MQ (320×180)', url: `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` },
        ],
        rssUrl: channelId ? `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}` : null,
      }, true);
    }

    if (mode === 'channel') {
      const url = normalizeChannelUrl(target);
      if (!url) return sendJson(res, 400, { error: 'Enter a valid @handle, UC... Channel ID, or channel URL.' });
      const ch = await fetchChannelPage(url);
      return sendJson(res, 200, ch, true);
    }

    if (mode === 'monetize') {
      const vid = extractVideoId(target);
      const channelUrl = !vid ? normalizeChannelUrl(target) : null;
      if (!vid && !channelUrl) {
        return sendJson(res, 400, { error: 'Paste a YouTube video link, Short link, @handle, or channel link.' });
      }

      if (vid) {
        const { player, watchData } = await fetchVideoPage(vid);
        const vd = asObj(player?.videoDetails);
        if (!vd) return sendJson(res, 404, { error: 'Public video data not found.' });
        const sig = analyzeVideoMonetization(player, watchData);
        const channelId = asStr(vd.channelId);
        let hasMembership = false;
        let subscriberText: string | null = null;
        if (channelId) {
          try {
            const ch = await fetchChannelPage(`https://www.youtube.com/channel/${channelId}`);
            hasMembership = ch.hasMembership;
            subscriberText = ch.subscriberText;
          } catch { /* optional enrichment */ }
        }
        const strongSignals = [...sig.strongSignals];
        if (hasMembership && !strongSignals.some((s) => s.includes('Memberships'))) {
          strongSignals.unshift('Channel Memberships (Join button) detected — requires active YPP');
        }
        const subApprox = parseSubCountApprox(subscriberText);
        const verdict =
          strongSignals.length > 0
            ? 'Monetized (Confirmed YPP Features)'
            : subApprox !== null && subApprox < 500
              ? 'Not Monetized (Below 500 Subscribers)'
              : sig.hasAdSlots
                ? 'Likely Monetized (Active Ad Signals)'
                : 'Likely Not Monetized (No Ad Signals)';
        return sendJson(res, 200, {
          targetType: 'video',
          name: asStr(vd.title),
          channelName: asStr(vd.author),
          channelId,
          subscriberText,
          verdict,
          strongSignals,
          weakSignals: sig.weakSignals,
          videosChecked: [{ id: vid, title: asStr(vd.title), hasSuperThanks: sig.hasSuperThanks || sig.hasJoin, hasAdSlots: sig.hasAdSlots }],
          honestWarning: 'Note: Under YouTube’s Right to Monetize policy, YouTube can occasionally run ads on non-monetized or demonetized videos. Only YouTube Studio shows official Partner status.',
        }, true);
      }

      // Channel input: check Memberships + up to 3 recent long-form videos (/videos tab first, RSS fallback)
      const ch = await fetchChannelPage(channelUrl!);
      const recentIds = ch.recentVideoIds.length > 0
        ? ch.recentVideoIds.slice(0, 3)
        : await fetchRssVideoIds(ch.channelId, 3);
      const strongSignals: string[] = [];
      const weakSignals: string[] = [];
      if (ch.hasMembership) strongSignals.push('Channel Memberships (Join button) detected on channel page — requires active YPP');

      const videosChecked: Array<{ id: string; title: string; hasSuperThanks: boolean; hasAdSlots: boolean }> = [];
      let adVideoCount = 0;
      let readableCount = 0;
      for (const rv of recentIds) {
        try {
          const { player, watchData } = await fetchVideoPage(rv);
          const vd = asObj(player?.videoDetails);
          if (!vd) continue;
          readableCount += 1;
          const sig = analyzeVideoMonetization(player, watchData);
          if (sig.hasAdSlots) adVideoCount += 1;
          videosChecked.push({
            id: rv,
            title: asStr(vd.title) || rv,
            hasSuperThanks: sig.hasSuperThanks || sig.hasJoin,
            hasAdSlots: sig.hasAdSlots,
          });
          if (sig.hasJoin && !strongSignals.some((s) => s.includes('Memberships'))) {
            strongSignals.push('Channel Memberships (Join button) detected on recent video — requires active YPP');
          }
          if (sig.hasSuperThanks && !strongSignals.some((s) => s.includes('Super Thanks'))) {
            strongSignals.push('Super Thanks button detected on recent video — requires active YPP');
          }
        } catch { /* skip single unavailable video */ }
      }
      if (adVideoCount > 0) {
        weakSignals.push(`Active ad markers (yt_ad=1 / adPlacements) found on ${adVideoCount}/${readableCount} recent video(s)`);
      }

      const subApprox = parseSubCountApprox(ch.subscriberText);
      const verdict =
        strongSignals.length > 0
          ? 'Monetized (Confirmed YPP Features)'
          : subApprox !== null && subApprox < 500
            ? 'Not Monetized (Below 500 Subscribers)'
            : readableCount === 0
              ? 'Could Not Read Video Data (Use Desktop App)'
              : adVideoCount > 0
                ? 'Likely Monetized (Active Ad Signals)'
                : 'Likely Not Monetized (No Ad Signals)';

      return sendJson(res, 200, {
        targetType: 'channel',
        name: ch.name,
        channelName: ch.name,
        channelId: ch.channelId,
        subscriberText: ch.subscriberText,
        verdict,
        strongSignals,
        weakSignals,
        videosChecked,
        honestWarning:
          readableCount === 0
            ? 'YouTube withheld video player data from this cloud server IP (so we refuse to guess Not Monetized). Open the ChannelDesk Desktop App to check directly from your own IP.'
            : 'Note: Under YouTube’s Right to Monetize policy, YouTube can occasionally run ads on non-monetized or demonetized videos. Only YouTube Studio shows official Partner status.',
      }, true);
    }

    return sendJson(res, 400, { error: `Unknown lookup mode: ${mode}` });
  } catch (e) {
    return sendJson(res, 500, { error: e instanceof Error ? e.message : 'Lookup failed.' });
  }
}
