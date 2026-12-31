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

import {
  UA,
  YT_HEADERS,
  analyzeVideoMonetization,
  asObj,
  asStr,
  extractBalancedJson,
  extractVideoId,
  extractVideoIdsFromChannelHtml,
  hasRealJoinClue,
  normalizeChannelUrl,
  parseChannelCounts,
  parseSubCountApprox,
} from './_ytHelpers.js';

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
  // Single request: /videos returns channelMetadataRenderer, subscriber count, Join button, and recent uploads.
  const r = await fetch(`${url.replace(/\/+$/, '')}/videos?hl=en`, { headers: YT_HEADERS });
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
  const recentVideoIds = extractVideoIdsFromChannelHtml(html, 1, true);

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
    recentShortIds: [],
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

      // Low-request channel check: 1 request (/videos) + at most 1 watch page (stops after 1 req if Join button found!).
      const ch = await fetchChannelPage(channelUrl!);
      const strongSignals: string[] = [];
      const weakSignals: string[] = [];
      if (ch.hasMembership) strongSignals.push('Channel Memberships (Join button) detected on channel page — requires active YPP');

      const subApprox = parseSubCountApprox(ch.subscriberText);
      const longIds = ch.recentVideoIds.slice(0, 1);
      const videosChecked: Array<{ id: string; title: string; kind: 'video' | 'short'; hasSuperThanks: boolean; hasAdSlots: boolean }> = [];
      let longReadable = 0;
      let longAdCount = 0;

      if (strongSignals.length === 0 && !(subApprox !== null && subApprox < 500) && longIds.length > 0) {
        const id = longIds[0];
        try {
          const page = await fetchVideoPage(id);
          const vd = asObj(page.player?.videoDetails);
          if (vd) {
            const sig = analyzeVideoMonetization(page.player, page.watchData);
            longReadable = 1;
            if (sig.hasAdSlots) longAdCount = 1;
            videosChecked.push({
              id,
              title: asStr(vd.title) || id,
              kind: 'video',
              hasSuperThanks: sig.hasSuperThanks || sig.hasJoin,
              hasAdSlots: sig.hasAdSlots,
            });
            if (sig.hasJoin && !strongSignals.some((s) => s.includes('Memberships'))) {
              strongSignals.push('Channel Memberships (Join button) detected on latest video — requires active YPP');
            }
            if (sig.hasSuperThanks && !strongSignals.some((s) => s.includes('Super Thanks'))) {
              strongSignals.push('Super Thanks button detected on latest video — requires active YPP');
            }
          }
        } catch {
          // Leave longReadable = 0 so we never falsely guess Not Monetized.
        }
      }

      const readableCount = videosChecked.length;
      if (longAdCount > 0) {
        weakSignals.push(`Active ad markers (yt_ad=1 / adPlacements) found on ${longAdCount}/${readableCount} checked video(s)`);
      }

      const hadLongForm = longIds.length > 0;
      const verdict =
        strongSignals.length > 0
          ? 'Monetized (Confirmed YPP Features)'
          : subApprox !== null && subApprox < 500
            ? 'Not Monetized (Below 500 Subscribers)'
            : readableCount === 0 || (hadLongForm && longReadable === 0 && longAdCount === 0)
              ? 'Could Not Read Video Data (Use Browser Helper or Desktop App)'
              : longAdCount > 0
                ? 'Likely Monetized (Active Ad Signals)'
                : !hadLongForm
                  ? 'Unclear (No Long-Form Video Found)'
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
          strongSignals.length > 0 && videosChecked.length === 0
            ? 'Confirmed via public Join/Memberships button in 1 lightweight request.'
            : readableCount === 0 || (hadLongForm && longReadable === 0 && longAdCount === 0)
              ? 'YouTube withheld long-form player data from this cloud server IP (so we refuse to guess Not Monetized). Install the free Browser Helper extension (Chrome/Edge/Brave) or use the Desktop App.'
              : !hadLongForm
                ? 'No recent long-form video found on /videos (Shorts rarely expose public ad markers).'
                : 'Low-request check inspected 1 channel page + 1 latest video. Note: YouTube can run ads on non-monetized videos under its Right to Monetize policy.',
      }, true);
    }

    return sendJson(res, 400, { error: `Unknown lookup mode: ${mode}` });
  } catch (e) {
    return sendJson(res, 500, { error: e instanceof Error ? e.message : 'Lookup failed.' });
  }
}
