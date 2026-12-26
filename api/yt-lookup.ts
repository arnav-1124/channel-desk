/**
 * Lightweight Vercel Serverless Function (`/api/yt-lookup`).
 * Fetches ONLY public YouTube metadata (zero OAuth, zero cookies, zero storage).
 * Edge-cached for 5 min (`s-maxage=300`) for ultra-fast repeat lookups.
 *
 * Supported query params:
 *   - ?mode=video&target=<url-or-11char-id>
 *   - ?mode=channel&target=<@handle-or-channel-url-or-UCid>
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
  for (let i = start; i < html.length && i < start + 1_800_000; i += 1) {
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

function sendJson(res: { status(code: number): { setHeader(k: string, v: string): void; json(body: unknown): void }; setHeader(k: string, v: string): void }, code: number, body: unknown, cache = false) {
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
    return sendJson(res, 400, { error: 'Missing target parameter.' });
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
      if (!vid) return sendJson(res, 400, { error: 'Enter a valid YouTube video URL or 11-character ID.' });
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
      if (!vid) return sendJson(res, 400, { error: 'Enter a valid YouTube video URL or 11-character ID.' });
      const r = await fetch(`https://www.youtube.com/watch?v=${vid}&hl=en`, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (!r.ok) return sendJson(res, 502, { error: 'Could not read YouTube watch page.' });
      const html = await r.text();
      const player = extractBalancedJson(html, 'ytInitialPlayerResponse = ');
      const vd = asObj(player?.videoDetails);
      const mf = asObj(asObj(player?.microformat)?.playerMicroformatRenderer);
      if (!vd) return sendJson(res, 404, { error: 'Public video data not found (video may be private or removed).' });

      const hasYtAd = html.includes('"yt_ad"') || html.includes('"adPlacements"') || html.includes('"playerAds"');
      const hasPaidPromo = Boolean(player?.paidContentOverlay);
      const evidence: string[] = [];
      if (html.includes('"adPlacements"')) evidence.push('Found public adPlacements block');
      if (html.includes('"playerAds"')) evidence.push('Found public playerAds marker');
      if (html.includes('"yt_ad"')) evidence.push('Found yt_ad parameter in watch payload');
      if (hasPaidPromo) evidence.push('Creator marked video as containing paid promotion');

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
          detected: hasYtAd,
          confidence: hasYtAd ? 'Likely (public ad signal found)' : 'Unclear (no public ad slot returned)',
          evidence,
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
      if (!url) return sendJson(res, 400, { error: 'Enter a valid YouTube @handle, UC... ID, or channel URL.' });
      const r = await fetch(`${url}?hl=en`, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (!r.ok) return sendJson(res, 502, { error: 'Could not read YouTube channel page.' });
      const html = await r.text();
      const data = extractBalancedJson(html, 'ytInitialData = ');
      const meta = asObj(asObj(data?.metadata)?.channelMetadataRenderer);
      const id = asStr(meta?.externalId);
      if (!id) return sendJson(res, 404, { error: 'Public channel metadata not found.' });
      const kwRaw = asStr(meta?.keywords);
      const keywords = kwRaw.match(/"[^"]+"|\S+/g)?.map((k) => k.replace(/^"|"$/g, '')) ?? [];
      const thumbs = asObj(meta?.avatar)?.thumbnails;
      const avatarUrl = Array.isArray(thumbs) && thumbs.length > 0 ? asStr(asObj(thumbs[thumbs.length - 1])?.url) : '';
      const subMatch = html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/);
      const vidMatch = html.match(/"videosCountText":\{"runs":\[\{"text":"([^"]+)"/);

      return sendJson(res, 200, {
        channelId: id,
        name: asStr(meta?.title),
        vanityUrl: asStr(meta?.vanityChannelUrl || meta?.channelUrl),
        description: asStr(meta?.description),
        keywords,
        avatarUrl,
        subscriberText: subMatch?.[1] ?? null,
        videoCountText: vidMatch?.[1] ?? null,
        rssUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`,
      }, true);
    }

    return sendJson(res, 400, { error: `Unknown lookup mode: ${mode}` });
  } catch (e) {
    return sendJson(res, 500, { error: e instanceof Error ? e.message : 'Lookup failed.' });
  }
}
