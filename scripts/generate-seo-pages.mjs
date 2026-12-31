import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates static pre-rendered HTML pages + synced `sitemap.xml` & `robots.txt` right after `vite build`.
 * Gives Google, Bing & social cards instant route-specific `<title>`, `<meta name="description">`,
 * `<meta name="keywords">`, canonical URL, Open Graph (with 1200x630 `og-image.png`), Twitter Cards,
 * JSON-LD (`WebApplication` + `BreadcrumbList` + `FAQPage` + `HowTo`), AND crawlable `<noscript>` HTML
 * with ZERO SSR server cost!
 *
 * Set `SITE_URL=https://yourdomain.com` during Vercel/Cloudflare deploy to rewrite all canonical URLs.
 */
const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const siteUrl = (process.env.SITE_URL || 'https://channel-desk-two.vercel.app').replace(/\/+$/, '');
const ogImage = `${siteUrl}/og-image.png`;
const today = new Date().toISOString().slice(0, 10);

if (!fs.existsSync(baseHtmlPath)) {
  console.error('[seo] dist/index.html not found — run vite build first.');
  process.exit(1);
}

function unescapeJsString(raw) {
  return raw
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, ' ')
    .replace(/\\\\/g, '\\');
}

function extractStringArray(block, field) {
  const re = new RegExp(`${field}:\\s*\\[([\\s\\S]*?)\\]`);
  const match = block.match(re);
  if (!match) return [];
  return Array.from(match[1].matchAll(/'((?:\\'|[^'])*)'/g)).map((m) => unescapeJsString(m[1]));
}

function extractFaqArray(block) {
  const match = block.match(/faq:\s*\[([\s\S]*?)\]\s*,?\s*\}/);
  if (!match) return [];
  const items = [];
  const re = /q:\s*'((?:\\'|[^'])*)'\s*,\s*a:\s*'((?:\\'|[^'])*)'/g;
  let m;
  while ((m = re.exec(match[1])) !== null) {
    items.push({ q: unescapeJsString(m[1]), a: unescapeJsString(m[2]) });
  }
  return items;
}

function parseToolsFromFile(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const tools = [];
  const starts = Array.from(src.matchAll(/\{\s*\r?\n\s*slug:\s*'([^']+)'/g));
  for (let i = 0; i < starts.length; i += 1) {
    const startIdx = starts[i].index;
    const endIdx = i + 1 < starts.length ? starts[i + 1].index : src.length;
    const block = src.slice(startIdx, endIdx);
    const slug = starts[i][1];
    const getStr = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*'((?:\\\\'|[^'])*)'`));
      return m ? unescapeJsString(m[1]) : '';
    };
    const seoTitle = getStr('seoTitle');
    const seoDescription = getStr('seoDescription');
    if (!seoTitle || !seoDescription) continue;
    tools.push({
      route: `/tools/${slug}`,
      slug,
      name: getStr('name') || seoTitle.split('—')[0].trim(),
      shortDesc: getStr('shortDesc') || seoDescription,
      title: seoTitle,
      description: seoDescription,
      keywords: extractStringArray(block, 'keywords'),
      howTo: extractStringArray(block, 'howTo'),
      faq: extractFaqArray(block),
      priority: '0.90',
    });
  }
  return tools;
}

// Parse tool SEO metadata straight from src/lib/toolCatalog.ts + toolCatalogExtra.ts (single source of truth!)
const toolPages = [
  ...parseToolsFromFile(path.resolve('src/lib/toolCatalog.ts')),
  ...parseToolsFromFile(path.resolve('src/lib/toolCatalogExtra.ts')),
];

if (toolPages.length < 30) {
  console.error(`[seo] Expected 30+ tools, parsed only ${toolPages.length}. Check catalog syntax.`);
  process.exit(1);
}

const CORE_PAGES = [
  {
    route: '/dashboard',
    name: 'Dashboard',
    title: 'Dashboard — YouTube Channel Analytics & Outlier Finder | ChannelDesk',
    description:
      'Analyze your own channels and competitor Watchlist side by side with Publishing Timeline, Content Mix, Upload Readiness Health, and Outlier Video Finder.',
    keywords: ['youtube dashboard', 'youtube analytics planner', 'outlier video finder'],
    priority: '0.90',
  },
  {
    route: '/tools',
    name: 'Free YouTube Creator Tools',
    title: 'Free YouTube Creator Tools — Tag Extractor, Revenue, SEO & Resizer | ChannelDesk',
    description:
      `Use ${toolPages.length} fast, accurate YouTube tools with transparent source badges: Tag Extractor, Video Data Viewer, Channel ID Finder, Revenue & Watch Time Calculators, SEO Checker, Studio CSV Analyzer, QR Code, Chapters Formatter & more.`,
    keywords: ['free youtube tools', 'youtube tag extractor', 'youtube revenue calculator', 'youtube seo checker'],
    priority: '0.95',
  },
  {
    route: '/content',
    name: 'YouTube Content Board',
    title: 'YouTube Content Board — Kanban, List & Publishing Calendar | ChannelDesk',
    description:
      'Plan YouTube videos, Shorts, and Community posts across Idea, Script, Edit, Review, Ready, and Published stages with drag-and-drop and 1-click Copy buttons.',
    keywords: ['youtube content board', 'youtube video planner', 'youtube shorts calendar'],
    priority: '0.85',
  },
  {
    route: '/channels',
    name: 'Channels & Competitor Watchlist',
    title: 'YouTube Channels & Competitor Watchlist Manager | ChannelDesk',
    description:
      'Organize all your own YouTube channels separately from competitor Watchlist channels. Import public stats, track snapshots, and export Notion, CSV, Excel, or PDF reports.',
    keywords: ['youtube watchlist', 'youtube competitor tracker', 'multi channel youtube manager'],
    priority: '0.85',
  },
  {
    route: '/theme',
    name: 'Theme Studio',
    title: 'Theme Studio — Live tweakcn-Compatible Colors, Fonts & Presets | ChannelDesk',
    description:
      'Customize ChannelDesk with 12 built-in flat presets, custom saved presets, typography & spacing controls, Dark/Light toggle, and validated tweakcn.com CSS import.',
    keywords: ['tweakcn theme studio', 'shadcn theme editor', 'custom dashboard themes'],
    priority: '0.60',
  },
  {
    route: '/transparency',
    name: 'How It Works & Privacy',
    title: 'How It Works & Privacy — Offline Features & Network Transparency | ChannelDesk',
    description:
      'Plain-English breakdown of every offline feature, on-demand public internet lookup, and Web vs Desktop capability in ChannelDesk.',
    keywords: ['privacy first youtube tool', 'offline youtube manager'],
    priority: '0.70',
  },
  {
    route: '/settings',
    name: 'Folders & Storage',
    title: 'Folders, Cloud Drive Setup & Recycle Bin | ChannelDesk',
    description:
      'Connect any local folder, Google Drive, OneDrive, or Dropbox folder for 2-way ChannelDesk sync and restore deleted items safely from your Recycle bin.',
    keywords: ['google drive youtube workflow', 'local first creator storage'],
    priority: '0.50',
  },
];

const ALL_PAGES = [...CORE_PAGES, ...toolPages];
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

function buildNoscriptHtml(page) {
  const isToolsIndex = page.route === '/tools';
  const links = isToolsIndex
    ? `<h2>All ${toolPages.length} Free Tools</h2><ul>${toolPages
        .map((t) => `<li><a href="${t.route}">${escapeAttr(t.name)}</a> — ${escapeAttr(t.shortDesc)}</li>`)
        .join('')}</ul>`
    : page.route.startsWith('/tools/')
      ? [
          page.howTo?.length
            ? `<h2>How to Use ${escapeAttr(page.name)}</h2><ol>${page.howTo
                .map((s) => `<li>${escapeAttr(s)}</li>`)
                .join('')}</ol>`
            : '',
          page.faq?.length
            ? `<h2>Frequently Asked Questions</h2>${page.faq
                .map((f) => `<h3>${escapeAttr(f.q)}</h3><p>${escapeAttr(f.a)}</p>`)
                .join('')}`
            : '',
          `<p><a href="/tools">Browse all ${toolPages.length} free YouTube creator tools</a></p>`,
        ].join('')
      : `<p><a href="/tools">Explore ${toolPages.length} free YouTube creator tools</a> | <a href="/dashboard">Open Dashboard</a></p>`;

  return `<noscript><main style="max-width:760px;margin:40px auto;padding:0 16px;font-family:system-ui,sans-serif;line-height:1.6"><h1>${escapeAttr(
    page.name || page.title.split('—')[0].trim(),
  )}</h1><p>${escapeAttr(page.description)}</p>${links}</main></noscript>`;
}

for (const page of ALL_PAGES) {
  const canonical = `${siteUrl}${page.route}`;
  const isTool = page.route.startsWith('/tools/');
  const kw = (page.keywords || []).join(', ');
  const scripts = [];

  scripts.push({
    id: 'static',
    data: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: page.name || page.title.split('—')[0].trim(),
      url: canonical,
      image: ogImage,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Web, Windows',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: page.description,
    },
  });

  scripts.push({
    id: 'static-bc',
    data: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: isTool
        ? [
            { '@type': 'ListItem', position: 1, name: 'ChannelDesk', item: `${siteUrl}/` },
            { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
            { '@type': 'ListItem', position: 3, name: page.name || page.title.split('—')[0].trim(), item: canonical },
          ]
        : [
            { '@type': 'ListItem', position: 1, name: 'ChannelDesk', item: `${siteUrl}/` },
            { '@type': 'ListItem', position: 2, name: page.name || page.title.split('—')[0].trim(), item: canonical },
          ],
    },
  });

  if (isTool && page.faq?.length > 0) {
    scripts.push({
      id: 'static-faq',
      data: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    });
  }

  if (isTool && page.howTo?.length > 0) {
    scripts.push({
      id: 'static-howto',
      data: {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: `How to use ${page.name}`,
        description: page.shortDesc,
        step: page.howTo.map((text, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          text,
        })),
      },
    });
  }

  const ldTags = scripts
    .map((s) => `  <script type="application/ld+json" data-seo="${s.id}">${JSON.stringify(s.data)}</script>`)
    .join('\n');

  const html = baseHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta name="keywords" content="[^"]*"\s*\/?>/, `<meta name="keywords" content="${escapeAttr(kw)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeAttr(ogImage)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeAttr(page.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeAttr(page.description)}" />`)
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, buildNoscriptHtml(page))
    .replace('</head>', `${ldTags}\n  </head>`);

  const outDir = path.join(distDir, page.route.slice(1));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

// Generate complete synced sitemap.xml & robots.txt automatically
const urls = [
  `  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ...ALL_PAGES.map(
    (p) => `  <url>\n    <loc>${siteUrl}${p.route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
  ),
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8');

const faqCount = toolPages.filter((t) => t.faq.length > 0).length;
const howToCount = toolPages.filter((t) => t.howTo.length > 0).length;
console.log(
  `[seo] Generated ${ALL_PAGES.length} pre-rendered HTML pages (${toolPages.length} tools: ${faqCount} w/ FAQPage, ${howToCount} w/ HowTo) + sitemap.xml (origin: ${siteUrl})`,
);
