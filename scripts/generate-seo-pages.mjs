import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates static pre-rendered HTML entrypoints per route right after `vite build`
 * so search crawlers receive route-specific <title>, <meta>, canonical, Open Graph,
 * Twitter Cards, JSON-LD, and <noscript> content WITHOUT needing an SSR server.
 *
 * Set `SITE_URL` env var during deploy (e.g. `https://your-domain.com`) to rewrite canonicals & sitemap.
 */
const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const siteUrl = (process.env.SITE_URL || 'https://channeldesk.app').replace(/\/+$/, '');

const PAGES = [
  {
    route: '/tools',
    title: 'Free YouTube Creator Tools — Revenue, Engagement, SEO & Image Resizer | ChannelDesk',
    description:
      'Use free offline YouTube tools: earnings & RPM calculator, watch-time estimator, SEO score checker, Studio CSV analyzer, topic ideas, thumbnail downloader, link builders, and banner/thumbnail resizer.',
  },
  {
    route: '/content',
    title: 'YouTube Content Board — Kanban, List & Publishing Calendar | ChannelDesk',
    description:
      'Plan YouTube videos, Shorts, and Community posts across Idea, Script, Edit, Review, Ready, and Published stages with drag-and-drop and 1-click Copy buttons.',
  },
  {
    route: '/channels',
    title: 'YouTube Channels & Competitor Watchlist Manager | ChannelDesk',
    description:
      'Organize all your own YouTube channels separately from competitor Watchlist channels. Import public stats, track snapshots, and export Notion, CSV, Excel, or PDF reports.',
  },
  {
    route: '/theme',
    title: 'Theme Studio — Live tweakcn-Compatible Colors, Fonts & Presets | ChannelDesk',
    description:
      'Customize ChannelDesk with 12 built-in flat presets, custom saved presets, typography & spacing controls, Dark/Light toggle, and validated tweakcn.com CSS import.',
  },
  {
    route: '/transparency',
    title: 'How It Works & Privacy — Offline Features & Network Transparency | ChannelDesk',
    description:
      'Plain-English breakdown of every offline feature, on-demand public internet lookup, and Web vs Desktop capability in ChannelDesk.',
  },
  {
    route: '/settings',
    title: 'Folders, Cloud Drive Setup & Recycle Bin | ChannelDesk',
    description:
      'Connect any local folder, Google Drive, OneDrive, or Dropbox folder for 2-way ChannelDesk sync and restore deleted items safely from your Recycle bin.',
  },
];

if (!fs.existsSync(baseHtmlPath)) {
  console.error('[seo] dist/index.html not found — run vite build first.');
  process.exit(1);
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

for (const page of PAGES) {
  const canonical = `${siteUrl}${page.route}`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.title.split('—')[0].trim(),
    url: canonical,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web, Windows',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: page.description,
  });

  let html = baseHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
    .replace('</head>', `  <script type="application/ld+json" data-seo="static">${jsonLd}</script>\n  </head>`);

  const outDir = path.join(distDir, page.route.slice(1));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

// Keep sitemap & robots synced if SITE_URL env var is overridden at deploy time
if (process.env.SITE_URL) {
  const smPath = path.join(distDir, 'sitemap.xml');
  if (fs.existsSync(smPath)) {
    fs.writeFileSync(smPath, fs.readFileSync(smPath, 'utf8').replaceAll('https://channeldesk.app', siteUrl));
  }
  const rbPath = path.join(distDir, 'robots.txt');
  if (fs.existsSync(rbPath)) {
    fs.writeFileSync(rbPath, fs.readFileSync(rbPath, 'utf8').replaceAll('https://channeldesk.app', siteUrl));
  }
}

console.log(`[seo] Generated ${PAGES.length} pre-rendered route HTML pages in dist/ (origin: ${siteUrl})`);
