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
  for (let i = start; i < html.length && i < start + 2_200_000; i += 1) {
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

function hasChannelMembershipClue(html: string): boolean {
  return (
    /"title":"Join"/.test(html) ||
    /sponsorshipsOfferTeaserRenderer/.test(html) ||
    /channelMembership/.test(html) ||
    /\/membership\b/.test(html)
  );
}

function analyzeVideoMonetization(html: string, player: Record<string, unknown> | null) {
  const hasSuperThanks =
    /thanksButton|superThanks|showOfferEngagementPanel|paidDigitalGoodsRenderer/i.test(html);
  const hasAdPlacements = html.includes('"adPlacements"');
  const hasPlayerAds = html.includes('"playerAds"');
  const hasYtAd = html.includes('"yt_ad"');
  const hasPaidPromo = Boolean(player?.paidContentOverlay);

  const strongSignals: string[] = [];
  const weakSignals: string[] = [];
  if (hasSuperThanks) strongSignals.push('Super Thanks / fan-funding button marker found (requires YPP)');
  if (hasAdPlacements) weakSignals.push('Public adPlacements block present (YouTube also runs ads on non-monetized & demonetized videos)');
  if (hasPlayerAds) weakSignals.push('Public playerAds slot present (weak clue — YouTube keeps ad revenue on non-YPP videos)');
  if (hasYtAd) weakSignals.push('yt_ad parameter present (weak clue — does NOT prove creator earns revenue)');
  if (hasPaidPromo) weakSignals.push('Paid promotion badge set by creator (brand deal, separate from AdSense YPP)');

  return { hasSuperThanks, hasAdSlots: hasAdPlacements || hasPlayerAds || hasYtAd, strongSignals, weakSignals };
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
  const r = await fetch(`https://www.youtube.com/watch?v=${vid}&hl=en`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
  });
  if (!r.ok) throw new Error('Could not read YouTube watch page.');
  const html = await r.text();
  const player = extractBalancedJson(html, 'ytInitialPlayerResponse = ');
  return { html, player };
}

async function fetchChannelPage(url: string) {
  const r = await fetch(`${url}?hl=en`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
  });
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
  const hasMembership = hasChannelMembershipClue(html);
  const recentVideoIds = extractVideoIdsFromChannelHtml(html, 5);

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
      const { html, player } = await fetchVideoPage(vid);
      const vd = asObj(player?.videoDetails);
      const mf = asObj(asObj(player?.microformat)?.playerMicroformatRenderer);
      if (!vd) return sendJson(res, 404, { error: 'Public video data not found (video may be private or removed).' });

      const sig = analyzeVideoMonetization(html, player);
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
        const { html, player } = await fetchVideoPage(vid);
        const vd = asObj(player?.videoDetails);
        if (!vd) return sendJson(res, 404, { error: 'Public video data not found.' });
        const sig = analyzeVideoMonetization(html, player);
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
        if (hasMembership) strongSignals.unshift('Channel Memberships (Join button) detected — requires YPP');
        const subApprox = parseSubCountApprox(subscriberText);
        const verdict =
          strongSignals.length > 0
            ? 'Likely Monetized (Strong YPP Proof)'
            : subApprox !== null && subApprox < 500
              ? 'Not Monetized (Below 500 Subscribers)'
              : sig.hasAdSlots
                ? 'Cannot Confirm — Ads Seen Only'
                : 'Cannot Confirm — No Public YPP Features';
        return sendJson(res, 200, {
          targetType: 'video',
          name: asStr(vd.title),
          channelName: asStr(vd.author),
          channelId,
          subscriberText,
          verdict,
          strongSignals,
          weakSignals: sig.weakSignals,
          videosChecked: [{ id: vid, title: asStr(vd.title), hasSuperThanks: sig.hasSuperThanks, hasAdSlots: sig.hasAdSlots }],
          honestWarning: 'YouTube can run ads on non-monetized and demonetized videos under its Right to Monetize policy. Only YouTube Studio shows official monetization status.',
        }, true);
      }

      // Channel input: check Memberships + up to 3 recent public videos (RSS with instant HTML fallback)
      const ch = await fetchChannelPage(channelUrl!);
      const rssIds = await fetchRssVideoIds(ch.channelId, 3);
      const recentIds = rssIds.length > 0 ? rssIds : ch.recentVideoIds.slice(0, 3);
      const strongSignals: string[] = [];
      const weakSignals: string[] = [];
      if (ch.hasMembership) strongSignals.push('Channel Memberships (Join button) detected — requires YPP');

      const videosChecked: Array<{ id: string; title: string; hasSuperThanks: boolean; hasAdSlots: boolean }> = [];
      for (const rv of recentIds) {
        try {
          const { html, player } = await fetchVideoPage(rv);
          const vd = asObj(player?.videoDetails);
          const sig = analyzeVideoMonetization(html, player);
          videosChecked.push({
            id: rv,
            title: asStr(vd?.title) || rv,
            hasSuperThanks: sig.hasSuperThanks,
            hasAdSlots: sig.hasAdSlots,
          });
          if (sig.hasSuperThanks && !strongSignals.some((s) => s.includes('Super Thanks'))) {
            strongSignals.push('Super Thanks / fan-funding detected on recent video (requires YPP)');
          }
          if (sig.hasAdSlots && weakSignals.length === 0) {
            weakSignals.push('Public ad slots detected on recent video(s) — weak clue only, because YouTube also runs ads on non-monetized & demonetized channels');
          }
        } catch { /* skip single unavailable video */ }
      }

      const subApprox = parseSubCountApprox(ch.subscriberText);
      const verdict =
        strongSignals.length > 0
          ? 'Likely Monetized (Strong YPP Proof)'
          : subApprox !== null && subApprox < 500
            ? 'Not Monetized (Below 500 Subscribers)'
            : videosChecked.length === 0
              ? 'Could Not Load Recent Videos'
              : weakSignals.length > 0
                ? 'Cannot Confirm — Ads Seen Only'
                : 'Cannot Confirm — Eligible Size, No Public YPP Features';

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
        honestWarning: 'YouTube can run ads on non-monetized and demonetized channels and keep 100% of the revenue. Only Memberships/Super Thanks are strong public YPP clues — and only YouTube Studio shows official monetization status.',
      }, true);
    }

    return sendJson(res, 400, { error: `Unknown lookup mode: ${mode}` });
  } catch (e) {
    return sendJson(res, 500, { error: e instanceof Error ? e.message : 'Lookup failed.' });
  }
}
