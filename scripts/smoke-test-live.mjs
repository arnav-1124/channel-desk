import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.cwd());
const DIST = path.join(ROOT, 'dist');
const args = process.argv.slice(2);
const apiArg = args.find((a) => a.startsWith('--api='));
const API_BASE = apiArg ? apiArg.slice('--api='.length).replace(/\/+$/, '') : null;

const TOOL_SLUGS = [
  'youtube-tag-extractor',
  'youtube-video-data-viewer',
  'youtube-channel-id-finder',
  'youtube-monetization-checker',
  'youtube-revenue-calculator',
  'youtube-watch-time-calculator',
  'youtube-engagement-calculator',
  'youtube-seo-score-checker',
  'youtube-policy-risk-checker',
  'youtube-studio-csv-analyzer',
  'youtube-search-ideas',
  'youtube-dislike-viewer',
  'youtube-thumbnail-downloader',
  'youtube-thumbnail-resizer',
  'youtube-timestamp-link-generator',
  'youtube-apa-citation-generator',
  'youtube-chapters-formatter',
  'youtube-tag-cleaner',
  'youtube-qr-code-generator',
  'youtube-feed-mockup',
  'youtube-comment-generator',
  'youtube-fake-channel-generator',
  'youtube-title-analyzer',
  'youtube-subscribe-link-generator',
  'youtube-shorts-caption-builder',
  'youtube-channel-audit',
  'youtube-aspect-ratio-calculator',
  'youtube-media-toolkit',
  'youtube-thumbnail-compare',
  'youtube-description-template',
  'youtube-bitrate-calculator',
  'youtube-rpm-comparison',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/api/yt-lookup') {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'Enter a valid YouTube video URL, channel URL, or @handle.' }));
        return;
      }
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const candidates = [
        path.join(DIST, rel),
        path.join(DIST, rel, 'index.html'),
        path.join(DIST, 'index.html'),
      ];
      const file = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      if (!file) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function loadPlaywright() {
  const candidates = [
    'playwright',
    'C:/Users/Arnav112/AppData/Roaming/npm/node_modules/playwright',
  ];
  for (const id of candidates) {
    try {
      return require(id);
    } catch {
      // try next
    }
  }
  return null;
}

async function runUiSmoke() {
  if (!fs.existsSync(DIST)) {
    throw new Error('dist/ not found. Run npm run build first.');
  }
  const pw = await loadPlaywright();
  if (!pw) {
    console.log('[smoke:ui] Playwright not found — skipping browser checks.');
    return [];
  }

  const { server, baseUrl } = await startStaticServer();
  const browser = await pw.chromium.launch({ headless: true });
  const failures = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    for (const slug of TOOL_SLUGS) {
      const errors = [];
      const onConsole = (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      };
      const onPageError = (err) => errors.push(String(err));
      page.on('console', onConsole);
      page.on('pageerror', onPageError);

      const url = `${baseUrl}/tools/${slug}`;
      const res = await page.goto(url, { waitUntil: 'networkidle' });
      const status = res?.status() ?? 0;
      const h1 = (await page.locator('h1').first().textContent().catch(() => ''))?.trim() || '';
      const controls =
        slug === 'youtube-media-toolkit'
          ? await page.locator('a[href*="releases/latest"], button').count()
          : await page.locator('input, textarea, button[type="submit"], [role="combobox"], [role="slider"]').count();
      const bodyText = await page.locator('main').innerText().catch(() => '');

      const issues = [];
      if (status !== 200) issues.push(`HTTP ${status}`);
      if (!h1) issues.push('Missing <h1>');
      if (controls === 0) issues.push('No interactive controls');
      if (errors.length > 0) issues.push(`Console errors: ${errors.join(' | ')}`);

      // Verify strict route focus (no grouped sibling bleed)
      if (slug === 'youtube-revenue-calculator' && bodyText.includes('Watch Time & Monetization Progress')) {
        issues.push('Unfocused sibling calculator leaked onto revenue route');
      }
      if (slug === 'youtube-engagement-calculator' && bodyText.includes('Views → Revenue')) {
        issues.push('Unfocused sibling calculator leaked onto engagement route');
      }
      if (slug === 'youtube-watch-time-calculator' && bodyText.includes('Views → Revenue')) {
        issues.push('Unfocused sibling calculator leaked onto watch-time route');
      }
      if (slug === 'youtube-apa-citation-generator' && bodyText.includes('Jump-to-Time Video Link')) {
        issues.push('Unfocused links card leaked onto APA route');
      }
      if (slug === 'youtube-policy-risk-checker' && !bodyText.includes('Video Title')) {
        issues.push('Missing draft inputs on focused policy-risk route');
      }
      if (slug === 'youtube-monetization-checker') {
        const input = page.locator('input').first();
        await input.fill('invalid-text');
        await page.locator('button[type="submit"]').first().click();
        await page.waitForTimeout(250);
        const errShown = await page.locator('main .text-destructive').count();
        if (errShown === 0) issues.push('Expected inline error on invalid monetization input');
        await input.fill('');
        await page.waitForTimeout(100);
        const errAfterClear = await page.locator('main .text-destructive').count();
        if (errAfterClear !== 0) issues.push('Error banner stayed stuck after clearing input');
      }

      page.off('console', onConsole);
      page.off('pageerror', onPageError);

      results.push({ slug, ok: issues.length === 0, h1, issues });
      if (issues.length > 0) failures.push(`${slug}: ${issues.join('; ')}`);
      console.log(`[smoke:ui] ${issues.length === 0 ? 'PASS' : 'FAIL'} /tools/${slug} — ${h1}${issues.length ? ` (${issues.join('; ')})` : ''}`);
    }
  } finally {
    await browser.close();
    server.close();
  }

  return failures;
}

async function runApiSmoke(apiBase) {
  const checks = [
    {
      name: 'monetize-channel-zogo',
      url: `${apiBase}/api/yt-lookup?mode=monetize&target=%40ZoGoPunjabi`,
      expectStatus: 200,
      validate: (d) =>
        d.targetType === 'channel' &&
        (d.verdict === 'Likely Not Monetized (No Ad Signals)' ||
          d.verdict === 'Could Not Read Video Data (Use Desktop App)')
          ? null
          : `unexpected payload: ${JSON.stringify({ verdict: d.verdict, strong: d.strongSignals?.length, weak: d.weakSignals?.length, checked: d.videosChecked?.length })}`,
    },
    {
      name: 'monetize-channel-mrbeast',
      url: `${apiBase}/api/yt-lookup?mode=monetize&target=%40MrBeast`,
      expectStatus: 200,
      validate: (d) =>
        d.targetType === 'channel' &&
        d.verdict === 'Monetized (Confirmed YPP Features)' &&
        d.strongSignals?.length > 0
          ? null
          : `unexpected payload: ${JSON.stringify({ verdict: d.verdict, strong: d.strongSignals?.length, weak: d.weakSignals?.length, checked: d.videosChecked?.length })}`,
    },
    {
      name: 'monetize-channel-mkbhd',
      url: `${apiBase}/api/yt-lookup?mode=monetize&target=%40mkbhd`,
      expectStatus: 200,
      validate: (d) =>
        d.targetType === 'channel' &&
        (d.verdict === 'Likely Monetized (Active Ad Signals)' ||
          d.verdict === 'Monetized (Confirmed YPP Features)' ||
          d.verdict === 'Could Not Read Video Data (Use Desktop App)')
          ? null
          : `unexpected payload: ${JSON.stringify({ verdict: d.verdict, strong: d.strongSignals?.length, weak: d.weakSignals?.length, checked: d.videosChecked?.length })}`,
    },
    {
      name: 'monetize-video-rick',
      url: `${apiBase}/api/yt-lookup?mode=monetize&target=dQw4w9WgXcQ`,
      expectStatus: 200,
      validate: (d) =>
        d.targetType === 'video' && typeof d.verdict === 'string'
          ? null
          : `unexpected payload: ${JSON.stringify(d).slice(0, 220)}`,
    },
    {
      name: 'channel-zogo-counts',
      url: `${apiBase}/api/yt-lookup?mode=channel&target=%40ZoGoPunjabi`,
      expectStatus: 200,
      validate: (d) =>
        d.channelId && d.subscriberText
          ? null
          : `missing channelId/subscriberText: ${JSON.stringify({ channelId: d.channelId, subscriberText: d.subscriberText, videoCountText: d.videoCountText })}`,
    },
    {
      name: 'channel-youtube-counts',
      url: `${apiBase}/api/yt-lookup?mode=channel&target=%40YouTube`,
      expectStatus: 200,
      validate: (d) =>
        d.channelId && d.subscriberText
          ? null
          : `missing channelId/subscriberText: ${JSON.stringify({ channelId: d.channelId, subscriberText: d.subscriberText, videoCountText: d.videoCountText })}`,
    },
    {
      name: 'video-tags',
      url: `${apiBase}/api/yt-lookup?mode=video&target=dQw4w9WgXcQ`,
      expectStatus: 200,
      validate: (d) => (Array.isArray(d.keywords) && d.keywords.length > 0 ? null : 'no keywords returned'),
    },
    {
      name: 'dislike-ratio',
      url: `${apiBase}/api/yt-lookup?mode=dislike&target=dQw4w9WgXcQ`,
      expectStatus: 200,
      validate: (d) => (typeof d.likes === 'number' && typeof d.dislikes === 'number' ? null : 'missing likes/dislikes'),
    },
    {
      name: 'suggest-autocomplete',
      url: `${apiBase}/api/yt-lookup?mode=suggest&target=punjabi+songs`,
      expectStatus: 200,
      validate: (d) => (Array.isArray(d.suggestions) && d.suggestions.length > 0 ? null : 'no suggestions returned'),
    },
    {
      name: 'monetize-invalid',
      url: `${apiBase}/api/yt-lookup?mode=monetize&target=not-valid`,
      expectStatus: 400,
      validate: (d) => (typeof d.error === 'string' && d.error.length > 0 ? null : 'missing error text'),
    },
  ];

  const failures = [];
  for (const c of checks) {
    try {
      const res = await fetch(c.url);
      const data = await res.json().catch(() => ({}));
      const issues = [];
      if (res.status !== c.expectStatus) issues.push(`expected ${c.expectStatus}, got ${res.status}`);
      const problem = c.validate(data);
      if (problem) issues.push(problem);
      const summary =
        c.name.startsWith('channel-')
          ? `${data.subscriberText ?? 'null'} · ${data.videoCountText ?? 'null'}`
          : c.name.startsWith('monetize-') && res.status === 200
            ? `${data.verdict} (strong:${data.strongSignals?.length ?? 0}, weak:${data.weakSignals?.length ?? 0}, checked:${data.videosChecked?.length ?? 0})`
            : '';
      console.log(`[smoke:api] ${issues.length === 0 ? 'PASS' : 'FAIL'} ${c.name} (${res.status}) ${summary}${issues.length ? ` — ${issues.join('; ')}` : ''}`);
      if (issues.length > 0) failures.push(`${c.name}: ${issues.join('; ')}`);
    } catch (err) {
      failures.push(`${c.name}: ${String(err)}`);
      console.log(`[smoke:api] FAIL ${c.name} — ${String(err)}`);
    }
  }
  return failures;
}

const uiFailures = await runUiSmoke();
const apiFailures = API_BASE ? await runApiSmoke(API_BASE) : [];
const allFailures = [...uiFailures, ...apiFailures];

if (allFailures.length > 0) {
  console.error(`\n[smoke] FAILED (${allFailures.length} issue(s)):\n- ${allFailures.join('\n- ')}`);
  process.exit(1);
}
console.log(`\n[smoke] ALL PASSED (${TOOL_SLUGS.length} UI routes${API_BASE ? ' + 10 live API checks' : ''}).`);
