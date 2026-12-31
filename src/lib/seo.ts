import { findToolBySlug } from './toolCatalog';

export interface RouteSeoEntry {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  changeFreq: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

export const SITE_NAME = 'ChannelDesk';
export const DEFAULT_SITE_ORIGIN = 'https://channel-desk-two.vercel.app';

export function getSiteOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http')) {
    return window.location.origin;
  }
  return DEFAULT_SITE_ORIGIN;
}

export const ROUTE_SEO: RouteSeoEntry[] = [
  {
    path: '/',
    title: 'ChannelDesk — Free Local-First YouTube Channel Manager & Creator Tools',
    description:
      'Manage multiple YouTube channels, track competitors in a Watchlist, plan videos on a Kanban board, and run free creator tools locally with zero lock-in.',
    keywords: [
      'youtube channel manager',
      'free youtube creator tools',
      'youtube competitor tracker',
      'local-first youtube planner',
      'youtube content calendar',
    ],
    changeFreq: 'weekly',
    priority: 1.0,
  },
  {
    path: '/dashboard',
    title: 'Dashboard — YouTube Channel Analytics & Outlier Finder | ChannelDesk',
    description:
      'Analyze your own channels and competitor Watchlist side by side with Publishing Timeline, Content Mix, Upload Readiness Health, and Outlier Video Finder.',
    keywords: ['youtube dashboard', 'youtube analytics planner', 'outlier video finder'],
    changeFreq: 'weekly',
    priority: 0.9,
  },
  {
    path: '/tools',
    title: 'Free YouTube Creator Tools — Revenue, Engagement, SEO & Image Resizer | ChannelDesk',
    description:
      'Use free offline YouTube tools: earnings & RPM calculator, watch-time estimator, SEO score checker, Studio CSV report analyzer, search topic ideas, thumbnail downloader, link builders, and banner/thumbnail resizer.',
    keywords: [
      'youtube revenue calculator',
      'youtube money calculator',
      'youtube seo score checker',
      'youtube thumbnail resizer',
      'youtube banner safe zone',
      'youtube hashtag generator',
      'youtube engagement calculator',
    ],
    changeFreq: 'weekly',
    priority: 0.95,
  },
  {
    path: '/content',
    title: 'YouTube Content Board — Kanban, List & Publishing Calendar | ChannelDesk',
    description:
      'Plan YouTube videos, Shorts, and Community posts across Idea, Script, Edit, Review, Ready, and Published stages with drag-and-drop and 1-click Copy buttons.',
    keywords: [
      'youtube content board',
      'youtube video planner',
      'youtube shorts calendar',
      'youtube production kanban',
    ],
    changeFreq: 'weekly',
    priority: 0.85,
  },
  {
    path: '/channels',
    title: 'YouTube Channels & Competitor Watchlist Manager | ChannelDesk',
    description:
      'Organize all your own YouTube channels separately from competitor Watchlist channels. Import public stats, track snapshots, and export Notion, CSV, Excel, or PDF reports.',
    keywords: [
      'youtube watchlist',
      'youtube competitor analysis',
      'export youtube metadata csv notion',
      'multi channel youtube manager',
    ],
    changeFreq: 'weekly',
    priority: 0.85,
  },
  {
    path: '/theme',
    title: 'Theme Studio — Live tweakcn-Compatible Colors, Fonts & Presets | ChannelDesk',
    description:
      'Customize ChannelDesk with 12 built-in flat presets, custom saved presets, typography & spacing controls, Dark/Light toggle, and validated tweakcn.com CSS import.',
    keywords: ['tweakcn theme studio', 'shadcn theme editor', 'custom dashboard themes'],
    changeFreq: 'monthly',
    priority: 0.6,
  },
  {
    path: '/transparency',
    title: 'How It Works & Privacy — Offline Features & Network Transparency | ChannelDesk',
    description:
      'Plain-English breakdown of every offline feature, on-demand public internet lookup, and Web vs Desktop capability in ChannelDesk. Zero hidden tracking, zero login required.',
    keywords: ['privacy first youtube tool', 'offline youtube manager', 'open creator tools'],
    changeFreq: 'monthly',
    priority: 0.7,
  },
  {
    path: '/settings',
    title: 'Folders, Cloud Drive Setup & Recycle Bin | ChannelDesk',
    description:
      'Connect any local folder, Google Drive, OneDrive, or Dropbox folder for 2-way ChannelDesk sync and restore deleted items safely from your Recycle bin.',
    keywords: ['google drive youtube workflow', 'local first creator storage'],
    changeFreq: 'monthly',
    priority: 0.5,
  },
];

export function matchRouteSeo(pathname: string): RouteSeoEntry {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (clean.startsWith('/tools/')) {
    const slug = clean.slice('/tools/'.length);
    const tool = findToolBySlug(slug);
    if (tool) {
      return {
        path: `/tools/${tool.slug}`,
        title: tool.seoTitle,
        description: tool.seoDescription,
        keywords: tool.keywords,
        changeFreq: 'weekly',
        priority: 0.9,
      };
    }
  }
  return ROUTE_SEO.find((r) => r.path === clean) ?? ROUTE_SEO[0];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function upsertJsonLd(id: string, payload: unknown): void {
  let el = document.head.querySelector<HTMLScriptElement>(`script[data-seo="${id}"]`);
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.dataset.seo = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(payload);
}

function removeJsonLd(id: string): void {
  document.head.querySelector(`script[data-seo="${id}"]`)?.remove();
}

export function applyRouteSeo(pathname: string): void {
  if (typeof document === 'undefined') return;
  const entry = matchRouteSeo(pathname);
  const origin = getSiteOrigin();
  const canonical = `${origin}${entry.path}`;
  const ogImage = `${origin}/og-image.png`;

  document.title = entry.title;
  upsertMeta('name', 'description', entry.description);
  upsertMeta('name', 'keywords', entry.keywords.join(', '));
  upsertMeta('name', 'robots', 'index, follow, max-image-preview:large');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', entry.title);
  upsertMeta('property', 'og:description', entry.description);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', entry.title);
  upsertMeta('name', 'twitter:description', entry.description);
  upsertMeta('name', 'twitter:image', ogImage);
  upsertCanonical(canonical);

  upsertJsonLd('app', {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web, Windows',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: entry.description,
    url: canonical,
    image: ogImage,
  });

  if (entry.path.startsWith('/tools/')) {
    const tool = findToolBySlug(entry.path.slice('/tools/'.length));
    if (tool && tool.faq.length > 0) {
      upsertJsonLd('faq', {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: tool.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    } else {
      removeJsonLd('faq');
    }
    if (tool && tool.howTo.length > 0) {
      upsertJsonLd('howto', {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: `How to use ${tool.name}`,
        description: tool.shortDesc,
        step: tool.howTo.map((text, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          text,
        })),
      });
    } else {
      removeJsonLd('howto');
    }
  } else {
    removeJsonLd('faq');
    removeJsonLd('howto');
  }

  if (entry.path !== '/') {
    upsertJsonLd('breadcrumbs', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: entry.path.startsWith('/tools/')
        ? [
            { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Tools', item: `${origin}/tools` },
            { '@type': 'ListItem', position: 3, name: entry.title.split('—')[0].trim(), item: canonical },
          ]
        : [
            { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: entry.title.split('—')[0].trim(), item: canonical },
          ],
    });
  }
}
