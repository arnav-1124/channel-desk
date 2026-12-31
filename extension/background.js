import {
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
} from './ytHelpers.js';

const ALLOWED_ORIGINS = [
  'https://channel-desk-two.vercel.app',
  'https://channeldesk.app',
];

function isAllowedSender(sender) {
  const raw = sender?.origin || sender?.url || '';
  if (!raw) return false;
  try {
    const u = new URL(raw);
    if (ALLOWED_ORIGINS.includes(u.origin)) return true;
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

async function fetchPublic(url, init = {}) {
  return fetch(url, {
    ...init,
    credentials: 'omit',
    cache: 'no-store',
    headers: { ...YT_HEADERS, ...(init.headers || {}) },
  });
}

async function fetchVideoPage(vid) {
  const r = await fetchPublic(`https://www.youtube.com/watch?v=${vid}&hl=en`);
  if (!r.ok) throw new Error('Could not read YouTube watch page.');
  const html = await r.text();
  let player = extractBalancedJson(html, 'ytInitialPlayerResponse = ');
  const watchData = extractBalancedJson(html, 'ytInitialData = ');
  if (!asObj(player?.videoDetails)) {
    try {
      const ir = await fetchPublic('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: vid,
          context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'US' } },
        }),
      });
      if (ir.ok) {
        const ip = await ir.json();
        if (asObj(ip?.videoDetails)) player = ip;
      }
    } catch { /* ignore fallback error */ }
  }
  return { html, player, watchData };
}

async function fetchChannelPage(url) {
  // Single request: /videos includes channelMetadataRenderer, subscriber count, Join button, and recent uploads.
  const baseUrl = url.replace(/\/+$/, '');
  const r = await fetchPublic(`${baseUrl}/videos?hl=en`);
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

async function handleLookup(mode, rawTarget) {
  const target = String(rawTarget || '').trim();
  if (!target) throw new Error('Paste a YouTube video link, @handle, or channel link first.');

  if (mode === 'suggest') {
    if (target.length < 2) return { suggestions: [] };
    const r = await fetchPublic(`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(target)}`);
    if (!r.ok) throw new Error('Suggestion service returned an error.');
    const arr = await r.json();
    const suggestions = Array.isArray(arr[1]) ? arr[1].filter((x) => typeof x === 'string').slice(0, 15) : [];
    return { suggestions };
  }

  if (mode === 'dislike') {
    const vid = extractVideoId(target);
    if (!vid) throw new Error('Enter a valid YouTube video URL, Short link, or 11-character ID.');
    const r = await fetchPublic(`https://returnyoutubedislikeapi.com/votes?videoId=${vid}`);
    if (!r.ok) throw new Error('Dislike estimator service returned an error.');
    const d = await r.json();
    return {
      id: vid,
      likes: Number(d.likes ?? 0),
      dislikes: Number(d.dislikes ?? 0),
      rating: Number(d.rating ?? 0),
      viewCount: Number(d.viewCount ?? 0),
    };
  }

  if (mode === 'video') {
    const vid = extractVideoId(target);
    if (!vid) throw new Error('Enter a valid YouTube video URL, Short link, or 11-character ID.');
    const { player, watchData } = await fetchVideoPage(vid);
    const vd = asObj(player?.videoDetails);
    const mf = asObj(asObj(player?.microformat)?.playerMicroformatRenderer);
    if (!vd) throw new Error('Public video data not found (video may be private or removed).');
    const sig = analyzeVideoMonetization(player, watchData);
    const desc = asStr(vd.shortDescription);
    const hashtags = Array.from(new Set((desc.match(/#[\p{L}\p{N}_]+/gu) ?? []).slice(0, 20)));
    const channelId = asStr(vd.channelId);

    return {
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
      keywords: Array.isArray(vd.keywords) ? vd.keywords.filter((k) => typeof k === 'string') : [],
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
    };
  }

  if (mode === 'channel') {
    const url = normalizeChannelUrl(target);
    if (!url) throw new Error('Enter a valid @handle, UC... Channel ID, or channel URL.');
    return fetchChannelPage(url);
  }

  if (mode === 'monetize') {
    const vid = extractVideoId(target);
    const channelUrl = !vid ? normalizeChannelUrl(target) : null;
    if (!vid && !channelUrl) {
      throw new Error('Paste a YouTube video link, Short link, @handle, or channel link.');
    }

    if (vid) {
      // Single watch-page request (no extra channel fetch to protect your IP).
      const { player, watchData } = await fetchVideoPage(vid);
      const vd = asObj(player?.videoDetails);
      if (!vd) throw new Error('Public video data not found.');
      const sig = analyzeVideoMonetization(player, watchData);
      const channelId = asStr(vd.channelId);
      const strongSignals = [...sig.strongSignals];
      const verdict =
        strongSignals.length > 0
          ? 'Monetized (Confirmed YPP Features)'
          : sig.hasAdSlots
            ? 'Likely Monetized (Active Ad Signals)'
            : 'Likely Not Monetized (No Ad Signals)';
      return {
        targetType: 'video',
        name: asStr(vd.title),
        channelName: asStr(vd.author),
        channelId,
        subscriberText: null,
        verdict,
        strongSignals,
        weakSignals: sig.weakSignals,
        videosChecked: [{ id: vid, title: asStr(vd.title), hasSuperThanks: sig.hasSuperThanks || sig.hasJoin, hasAdSlots: sig.hasAdSlots }],
        honestWarning: 'Note: Under YouTube’s Right to Monetize policy, YouTube can occasionally run ads on non-monetized or demonetized videos. Only YouTube Studio shows official Partner status.',
      };
    }

    // Low-request channel check: 1 request (/videos) + at most 1 watch page (stops after 1 req if Join button found!).
    const ch = await fetchChannelPage(channelUrl);
    const strongSignals = [];
    const weakSignals = [];
    if (ch.hasMembership) {
      strongSignals.push('Channel Memberships (Join button) detected on channel page — requires active YPP');
    }

    const subApprox = parseSubCountApprox(ch.subscriberText);
    const videosChecked = [];
    let longReadable = 0;
    let longAdCount = 0;
    let totalAdCount = 0;

    // Only fetch 1 recent video if we haven't already confirmed YPP via Join button or < 500 subs.
    const shouldCheckOneVideo =
      strongSignals.length === 0 &&
      !(subApprox !== null && subApprox < 500) &&
      ch.recentVideoIds.length > 0;

    if (shouldCheckOneVideo) {
      const id = ch.recentVideoIds[0];
      try {
        const page = await fetchVideoPage(id);
        const vd = asObj(page.player?.videoDetails);
        if (vd) {
          const sig = analyzeVideoMonetization(page.player, page.watchData);
          longReadable = 1;
          if (sig.hasAdSlots) {
            longAdCount = 1;
            totalAdCount = 1;
          }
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
        // Leave readableCount = 0 so we never falsely guess Not Monetized.
      }
    }

    const readableCount = videosChecked.length;
    if (totalAdCount > 0) {
      weakSignals.push(
        `Active ad markers (yt_ad=1 / adPlacements) found on ${totalAdCount}/${readableCount} checked video(s)`,
      );
    }

    const hadLongForm = ch.recentVideoIds.length > 0;
    const verdict =
      strongSignals.length > 0
        ? 'Monetized (Confirmed YPP Features)'
        : subApprox !== null && subApprox < 500
          ? 'Not Monetized (Below 500 Subscribers)'
          : readableCount === 0 || (hadLongForm && longReadable === 0 && totalAdCount === 0)
            ? 'Could Not Read Video Data'
            : longAdCount > 0
              ? 'Likely Monetized (Active Ad Signals)'
              : !hadLongForm
                ? 'Unclear (No Long-Form Video Found)'
                : 'Likely Not Monetized (No Ad Signals)';

    return {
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
          ? 'Confirmed via public Join/Memberships button in 1 lightweight request (no extra video fetches needed).'
          : readableCount === 0 || (hadLongForm && longReadable === 0 && totalAdCount === 0)
            ? 'YouTube did not return long-form player data right now. Try again later or open the ChannelDesk Desktop App.'
            : !hadLongForm
              ? 'No recent long-form video found on /videos (Shorts rarely expose public ad markers).'
              : 'Low-request check inspected 1 channel page + 1 latest video to protect your IP. Note: YouTube can run ads on non-monetized videos under its Right to Monetize policy.',
    };
  }

  throw new Error(`Unknown lookup mode: ${mode}`);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isAllowedSender(sender)) {
    sendResponse({ ok: false, error: 'Unauthorized origin.' });
    return false;
  }
  if (message?.type === 'PING') {
    sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
    return false;
  }
  if (message?.type === 'LOOKUP') {
    (async () => {
      try {
        const data = await handleLookup(message.mode, message.target);
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Lookup failed.' });
      }
    })();
    return true;
  }
  return false;
});
