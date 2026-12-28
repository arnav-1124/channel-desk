import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates static pre-rendered HTML pages + synced `sitemap.xml` right after `vite build`.
 * Gives Google, Bing & social cards instant route-specific `<title>`, `<meta name="description">`,
 * canonical URL, Open Graph, Twitter Cards, and JSON-LD (`WebApplication` + `BreadcrumbList`)
 * with ZERO SSR server cost!
 *
 * Set `SITE_URL=https://yourdomain.com` during Vercel/Cloudflare deploy to rewrite all URLs.
 */
const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const siteUrl = (process.env.SITE_URL || 'https://channeldesk.app').replace(/\/+$/, '');

if (!fs.existsSync(baseHtmlPath)) {
  console.error('[seo] dist/index.html not found — run vite build first.');
  process.exit(1);
}

// Parse tool SEO metadata straight from src/lib/toolCatalog.ts + toolCatalogExtra.ts (single source of truth!)
const catalogSrc = [
  fs.readFileSync(path.resolve('src/lib/toolCatalog.ts'), 'utf8'),
  fs.readFileSync(path.resolve('src/lib/toolCatalogExtra.ts'), 'utf8'),
].join('\n');
const toolPages = [];
const toolBlockRe = /slug:\s*'([^']+)'[\s\S]*?seoTitle:\s*'([^']+)'[\s\S]*?seoDescription:\s*'([^']+)'/g;
let m;
while ((m = toolBlockRe.exec(catalogSrc)) !== null) {
  toolPages.push({ route: `/tools/${m[1]}`, title: m[2], description: m[3], priority: '0.90' });
}

const CORE_PAGES = [
  {
    route: '/dashboard',
    title: 'Dashboard — YouTube Channel Analytics & Outlier Finder | ChannelDesk',
    description:
      'Analyze your own channels and competitor Watchlist side by side with Publishing Timeline, Content Mix, Upload Readiness Health, and Outlier Video Finder.',
    priority: '0.90',
  },
  {
    route: '/tools',
    title: 'Free YouTube Creator Tools — Tag Extractor, Revenue, SEO & Resizer | ChannelDesk',
    description:
      `Use ${toolPages.length} fast, accurate YouTube tools with transparent source badges: Tag Extractor, Video Data Viewer, Channel ID Finder, Revenue & Watch Time Calculators, SEO Checker, Studio CSV Analyzer, QR Code, Chapters Formatter & more.`,
    priority: '0.95',
  },
  {
    route: '/content',
    title: 'YouTube Content Board — Kanban, List & Publishing Calendar | ChannelDesk',
    description:
      'Plan YouTube videos, Shorts, and Community posts across Idea, Script, Edit, Review, Ready, and Published stages with drag-and-drop and 1-click Copy buttons.',
    priority: '0.85',
  },
  {
    route: '/channels',
    title: 'YouTube Channels & Competitor Watchlist Manager | ChannelDesk',
    description:
      'Organize all your own YouTube channels separately from competitor Watchlist channels. Import public stats, track snapshots, and export Notion, CSV, Excel, or PDF reports.',
    priority: '0.85',
  },
  {
    route: '/theme',
    title: 'Theme Studio — Live tweakcn-Compatible Colors, Fonts & Presets | ChannelDesk',
    description:
      'Customize ChannelDesk with 12 built-in flat presets, custom saved presets, typography & spacing controls, Dark/Light toggle, and validated tweakcn.com CSS import.',
    priority: '0.60',
  },
  {
    route: '/transparency',
    title: 'How It Works & Privacy — Offline Features & Network Transparency | ChannelDesk',
    description:
      'Plain-English breakdown of every offline feature, on-demand public internet lookup, and Web vs Desktop capability in ChannelDesk.',
    priority: '0.70',
  },
  {
    route: '/settings',
    title: 'Folders, Cloud Drive Setup & Recycle Bin | ChannelDesk',
    description:
      'Connect any local folder, Google Drive, OneDrive, or Dropbox folder for 2-way ChannelDesk sync and restore deleted items safely from your Recycle bin.',
    priority: '0.50',
  },
];

const ALL_PAGES = [...CORE_PAGES, ...toolPages];
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

for (const page of ALL_PAGES) {
  const canonical = `${siteUrl}${page.route}`;
  const isTool = page.route.startsWith('/tools/');
  const appLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.title.split('—')[0].trim(),
    url: canonical,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web, Windows',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: page.description,
  };
  const breadLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: isTool
      ? [
          { '@type': 'ListItem', position: 1, name: 'ChannelDesk', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
          { '@type': 'ListItem', position: 3, name: page.title.split('—')[0].trim(), item: canonical },
        ]
      : [
          { '@type': 'ListItem', position: 1, name: 'ChannelDesk', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: page.title.split('—')[0].trim(), item: canonical },
        ],
  };

  const html = baseHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
    .replace(
      '</head>',
      `  <script type="application/ld+json" data-seo="static">${JSON.stringify(appLd)}</script>\n  <script type="application/ld+json" data-seo="static-bc">${JSON.stringify(breadLd)}</script>\n  </head>`,
    );

  const outDir = path.join(distDir, page.route.slice(1));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

// Generate complete synced sitemap.xml automatically
const urls = [
  `  <url>\n    <loc>${siteUrl}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ...ALL_PAGES.map(
    (p) => `  <url>\n    <loc>${siteUrl}${p.route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
  ),
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8');

console.log(`[seo] Generated ${ALL_PAGES.length} pre-rendered HTML pages (${toolPages.length} tool routes) + sitemap.xml (origin: ${siteUrl})`);
