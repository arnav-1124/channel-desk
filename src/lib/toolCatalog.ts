export type ToolCategory =
  | 'all'
  | 'calculators'
  | 'extractors'
  | 'seo'
  | 'media'
  | 'links';

export type SourceBadgeType =
  | 'Exact Formula'
  | 'Live Public Data'
  | 'Public Signal'
  | 'Your Studio File'
  | 'Community Est.';

export interface ToolFaqItem {
  q: string;
  a: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  shortDesc: string;
  categories: Exclude<ToolCategory, 'all'>[];
  sourceBadge: SourceBadgeType;
  iconKey:
    | 'dollar'
    | 'clock'
    | 'heart'
    | 'shield'
    | 'alert'
    | 'sheet'
    | 'tag'
    | 'info'
    | 'id'
    | 'badge'
    | 'search'
    | 'thumbs'
    | 'download'
    | 'image'
    | 'link'
    | 'quote'
    | 'chapters'
    | 'clean'
    | 'qr'
    | 'feed'
    | 'comment';
  iconColor: string;
  featured?: boolean;
  requiresLookup?: boolean;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  howTo: string[];
  accuracyNote: string;
  faq: ToolFaqItem[];
}

export const TOOL_CATEGORIES: Array<{ id: ToolCategory; label: string }> = [
  { id: 'all', label: 'All Tools' },
  { id: 'calculators', label: 'Calculators' },
  { id: 'extractors', label: 'Extractors' },
  { id: 'seo', label: 'SEO & Audit' },
  { id: 'media', label: 'Media & Images' },
  { id: 'links', label: 'Links & Credits' },
];

export const TOOL_CATALOG: ToolDefinition[] = [
  {
    slug: 'youtube-tag-extractor',
    name: 'Tag Extractor',
    shortDesc: 'Extract hidden real tags, channel keywords & title words from any public YouTube video.',
    categories: ['extractors', 'seo'],
    sourceBadge: 'Live Public Data',
    iconKey: 'tag',
    iconColor: 'text-violet-500',
    featured: true,
    requiresLookup: true,
    seoTitle: 'YouTube Tag Extractor — Copy Real Video & Channel Tags Free | ChannelDesk',
    seoDescription: 'Extract real tags and channel keywords from any public YouTube video or Short instantly. Select individual tags or copy all with zero login, ads, or CAPTCHAs.',
    keywords: ['youtube tag extractor', 'extract youtube tags', 'view youtube video tags', 'youtube keyword extractor'],
    howTo: ['Paste any public YouTube video or Shorts link.', 'Click Extract Tags to read live public metadata from YouTube.', 'Select individual tags or hit Copy All to paste into your draft.'],
    accuracyNote: 'Reads the exact keywords array published inside YouTube’s public watch page HTML — zero guessing or AI filler.',
    faq: [
      { q: 'Are these the real tags the creator added?', a: 'Yes. YouTube embeds a video’s exact tag list inside the public page data, and this tool displays it verbatim.' },
      { q: 'Do I need to sign in to YouTube?', a: 'No login, cookies, or OAuth permissions are ever required.' },
    ],
  },
  {
    slug: 'youtube-video-data-viewer',
    name: 'Video Data Viewer',
    shortDesc: 'Inspect real views, likes, duration, upload date, category, flags & full description.',
    categories: ['extractors', 'seo'],
    sourceBadge: 'Live Public Data',
    iconKey: 'info',
    iconColor: 'text-sky-500',
    featured: true,
    requiresLookup: true,
    seoTitle: 'YouTube Video Data Viewer — Exact Views, Date, Category & Tags | ChannelDesk',
    seoDescription: 'Inspect live public data for any YouTube video or Short: exact views, likes, upload date, duration, category, tags, description, and channel ID.',
    keywords: ['youtube video data viewer', 'youtube metadata viewer', 'youtube upload date checker', 'youtube category checker'],
    howTo: ['Paste any YouTube video or Short URL.', 'Click Inspect Video to fetch real public metadata.', 'Copy any field or inspect the exact public flags reported by YouTube.'],
    accuracyNote: 'Values come straight from YouTube’s public watch-page payload (videoDetails + microformat).',
    faq: [
      { q: 'Can it show exact upload dates for Shorts?', a: 'Yes — it reads the exact ISO publish date published in YouTube’s public metadata.' },
    ],
  },
  {
    slug: 'youtube-channel-id-finder',
    name: 'Channel ID & Feed Finder',
    shortDesc: 'Turn any @handle or channel URL into its exact UC... ID, stats & RSS feed URL.',
    categories: ['extractors', 'links'],
    sourceBadge: 'Live Public Data',
    iconKey: 'id',
    iconColor: 'text-cyan-500',
    featured: true,
    requiresLookup: true,
    seoTitle: 'YouTube Channel ID Finder — @Handle to UC ID & RSS Feed | ChannelDesk',
    seoDescription: 'Find any YouTube channel’s exact UC Channel ID, public subscriber count, channel keywords, and live RSS feed URL from an @handle or link.',
    keywords: ['youtube channel id finder', 'find youtube channel id from handle', 'youtube rss feed from handle'],
    howTo: ['Paste a channel @handle (e.g. @YouTube) or channel link.', 'Click Find Channel Info.', 'Copy the exact UC... Channel ID or ready-made RSS feed URL.'],
    accuracyNote: 'Extracts the canonical channelId directly from YouTube’s public channel page.',
    faq: [
      { q: 'Why do I need a UC Channel ID?', a: 'Discord bots, RSS readers, and YouTube automation tools require the permanent UC... ID rather than a changeable @handle.' },
    ],
  },
  {
    slug: 'youtube-monetization-checker',
    name: 'Monetization Signal Checker',
    shortDesc: 'Check public ad-signal clues on any video or channel with exact evidence shown.',
    categories: ['extractors', 'seo'],
    sourceBadge: 'Public Signal',
    iconKey: 'badge',
    iconColor: 'text-emerald-500',
    featured: true,
    requiresLookup: true,
    seoTitle: 'YouTube Monetization Checker — Transparent Public Ad Signal | ChannelDesk',
    seoDescription: 'Check whether a public YouTube video shows ad-serving signals, with transparent evidence explained honestly rather than blind guesses.',
    keywords: ['youtube monetization checker', 'is this youtube channel monetized', 'check youtube video ads'],
    howTo: [
      'Paste any public YouTube video link, Short link, channel URL, or @channelname.',
      'For channels, we check the Join/Memberships clue and up to 3 recent public videos from YouTube’s official RSS feed.',
      'Read Strong YPP Clues (Memberships/Super Thanks) separately from Weak Ad Clues.',
    ],
    accuracyNote: 'Important: Since 2021, YouTube can run ads on non-monetized AND demonetized channels under its Right to Monetize policy (keeping 100% of revenue). That is why NO website can prove monetization from ads alone. We separate Strong YPP Clues (Memberships / Super Thanks) from Weak Ad Clues — only YouTube Studio shows official Partner status.',
    faq: [
      { q: 'Can YouTube show ads on a demonetized or non-monetized channel?', a: 'Yes — under YouTube’s Terms of Service, YouTube runs ads on non-YPP and demonetized videos while keeping the revenue. Seeing an ad does NOT prove the creator is earning money.' },
      { q: 'What is the strongest public clue of real monetization?', a: 'Channel Memberships (Join button) and Super Thanks require active YouTube Partner Program enrollment — though many monetized creators leave them turned off.' },
    ],
  },
  {
    slug: 'youtube-revenue-calculator',
    name: 'Revenue & RPM Calculator',
    shortDesc: 'Estimate earnings using real custom RPM or transparent niche/region ranges.',
    categories: ['calculators'],
    sourceBadge: 'Exact Formula',
    iconKey: 'dollar',
    iconColor: 'text-emerald-500',
    featured: true,
    seoTitle: 'YouTube Revenue & RPM Calculator — Free Custom Earnings Math | ChannelDesk',
    seoDescription: 'Calculate YouTube earnings accurately with your own custom RPM or transparent niche presets. Shows exact formula (views / 1000 × RPM) instantly offline.',
    keywords: ['youtube revenue calculator', 'youtube money calculator', 'youtube rpm calculator', 'views to money calculator'],
    howTo: ['Pick a typical niche range OR type your exact RPM from YouTube Studio.', 'Adjust monthly or video views.', 'Verify the exact formula shown directly beneath the estimate.'],
    accuracyNote: 'Exact math: views ÷ 1,000 × RPM. Preset bands are broad industry estimates; plug in your Studio CSV RPM for real precision.',
    faq: [
      { q: 'Why do online YouTube money calculators differ so much?', a: 'RPM depends on viewer country, niche, video length, and ad season. Using your own custom RPM gives the only accurate estimate.' },
    ],
  },
  {
    slug: 'youtube-watch-time-calculator',
    name: 'Watch Time & YPP Calculator',
    shortDesc: 'Calculate total watch hours, YPP progress & exact views needed to hit 4,000 hours.',
    categories: ['calculators'],
    sourceBadge: 'Exact Formula',
    iconKey: 'clock',
    iconColor: 'text-amber-500',
    featured: true,
    seoTitle: 'YouTube Watch Time Calculator — 4,000 Hours Views Needed | ChannelDesk',
    seoDescription: 'Check your YouTube Partner Program progress (500 & 1,000 subs, 3,000 & 4,000 watch hours) and see exact views needed based on your average watch duration.',
    keywords: ['youtube watch time calculator', '4000 watch hours calculator', 'views needed for 4000 watch hours'],
    howTo: ['Enter your subscribers, long-form views, and average view duration.', 'See live progress toward both Fan Funding (500 subs) and Full Ad Revenue (1,000 subs).', 'Check the exact views needed to complete 4,000 watch hours.'],
    accuracyNote: 'Pure arithmetic: watchHours = (views × avgDurationSec) ÷ 3,600 and viewsNeeded = (targetHours × 3,600) ÷ avgDurationSec.',
    faq: [
      { q: 'Do Shorts views count toward the 4,000 public watch hours?', a: 'No — YouTube counts Shorts views separately toward the 10M (or 3M for fan funding) 90-day Shorts target.' },
    ],
  },
  {
    slug: 'youtube-engagement-calculator',
    name: 'Engagement Rate Calculator',
    shortDesc: 'Measure exact likes + comments per 100 views with clear ratio breakdown.',
    categories: ['calculators'],
    sourceBadge: 'Exact Formula',
    iconKey: 'heart',
    iconColor: 'text-rose-500',
    seoTitle: 'YouTube Engagement Rate Calculator — Likes & Comment Ratio | ChannelDesk',
    seoDescription: 'Calculate exact YouTube engagement rate, like ratio, and comment ratio instantly using transparent math: (likes + comments) / views × 100.',
    keywords: ['youtube engagement calculator', 'youtube engagement rate', 'youtube like ratio calculator'],
    howTo: ['Enter public views, likes, and comments.', 'Read total engagement rate plus separate like and comment ratios.'],
    accuracyNote: 'Formula: (likes + comments) ÷ views × 100. Because YouTube hides shares and saves publicly, only public likes & comments are included.',
    faq: [
      { q: 'What is a healthy YouTube engagement rate?', a: 'Typically 2.5%–5% is healthy, 5%–8% is strong, and 8%+ is unusually high for Shorts or passionate niches.' },
    ],
  },
  {
    slug: 'youtube-seo-score-checker',
    name: 'SEO Score Checker',
    shortDesc: 'Transparent 100-point checklist auditing title, description, chapters, tags & captions.',
    categories: ['seo'],
    sourceBadge: 'Exact Formula',
    iconKey: 'shield',
    iconColor: 'text-sky-500',
    seoTitle: 'YouTube SEO Score Checker — Free 100-Point Video Checklist | ChannelDesk',
    seoDescription: 'Audit any YouTube title, description, chapters, tags, hashtags, thumbnail, and captions with a transparent 100-point checklist — 100% offline.',
    keywords: ['youtube seo score checker', 'youtube video seo audit', 'youtube metadata checker'],
    howTo: ['Pick a draft from your connected folder OR paste title, description & tags.', 'Review each exact point row to see what passes and what to tighten.'],
    accuracyNote: 'Deterministic best-practice checklist — every single point is visible and reproducible. It does not predict YouTube’s private ranking algorithm.',
    faq: [
      { q: 'Does a 100/100 score guarantee views?', a: 'No tool can guarantee views. This checklist eliminates preventable metadata mistakes before upload so CTR and retention can shine.' },
    ],
  },
  {
    slug: 'youtube-policy-risk-checker',
    name: 'Policy Risk Pre-Check',
    shortDesc: 'Spot common advertiser-sensitive words in titles, descriptions & tags before uploading.',
    categories: ['seo'],
    sourceBadge: 'Exact Formula',
    iconKey: 'alert',
    iconColor: 'text-amber-500',
    seoTitle: 'YouTube Policy Risk Pre-Check — Title & Description Scanner | ChannelDesk',
    seoDescription: 'Scan your YouTube title, description, and tags locally for sensitive terms that commonly trigger limited ads before you publish.',
    keywords: ['youtube demonetization checker', 'youtube advertiser friendly check', 'youtube sensitive words checker'],
    howTo: ['Select a draft or paste your title, description & tags.', 'Review any highlighted terms with plain-English safety notes.'],
    accuracyNote: 'Local keyword hint list only — it never predicts YouTube’s actual automated/human review outcome.',
    faq: [
      { q: 'Does my script or title leave my computer?', a: 'Never. Scanning runs 100% locally in your browser or desktop app.' },
    ],
  },
  {
    slug: 'youtube-studio-csv-analyzer',
    name: 'Studio CSV Report Analyzer',
    shortDesc: 'Drop an exported YouTube Studio spreadsheet to analyze real views, watch time & RPM.',
    categories: ['calculators', 'seo'],
    sourceBadge: 'Your Studio File',
    iconKey: 'sheet',
    iconColor: 'text-emerald-500',
    featured: true,
    seoTitle: 'YouTube Studio CSV Analyzer — Private Real Revenue & RPM Viewer | ChannelDesk',
    seoDescription: 'Analyze your real exported YouTube Studio Analytics CSV files privately on your PC — exact views, watch hours, subscribers, revenue, CTR, and RPM.',
    keywords: ['youtube studio csv analyzer', 'youtube analytics csv viewer', 'real youtube rpm calculator'],
    howTo: ['In YouTube Studio, go to Analytics → Advanced Mode → Export CSV.', 'Drop the .csv file here — nothing is uploaded anywhere.', 'Inspect exact summed totals and top-performing entries.'],
    accuracyNote: '100% exact figures from your own official YouTube Studio export. Automatically skips YouTube’s "Total" summary row to prevent double-counting.',
    faq: [
      { q: 'Is my YouTube Studio revenue file uploaded to a server?', a: 'No — the file is parsed completely inside your browser/desktop memory and never leaves your computer.' },
    ],
  },
  {
    slug: 'youtube-search-ideas',
    name: 'Search Topic Ideas',
    shortDesc: 'Pull live YouTube search autocomplete phrases to find what viewers type right now.',
    categories: ['extractors', 'seo'],
    sourceBadge: 'Live Public Data',
    iconKey: 'search',
    iconColor: 'text-violet-500',
    requiresLookup: true,
    seoTitle: 'YouTube Search Autocomplete Tool — Free Topic & Keyword Ideas | ChannelDesk',
    seoDescription: 'Discover real-time YouTube search autocomplete phrases for any topic to plan clickable video titles and tags — zero login required.',
    keywords: ['youtube autocomplete tool', 'youtube keyword ideas', 'free youtube keyword research'],
    howTo: ['Type a seed topic (2+ characters).', 'Click Find Ideas to pull real live phrases straight from YouTube search.'],
    accuracyNote: 'Exact live suggestions returned by Google/YouTube’s public autocomplete endpoint (ds=yt).',
    faq: [
      { q: 'Are these real searches from YouTube?', a: 'Yes — these are the exact autocomplete predictions shown inside YouTube’s search box.' },
    ],
  },
  {
    slug: 'youtube-dislike-viewer',
    name: 'Like / Dislike Ratio Viewer',
    shortDesc: 'View public likes alongside community-estimated dislikes and average rating.',
    categories: ['extractors'],
    sourceBadge: 'Community Est.',
    iconKey: 'thumbs',
    iconColor: 'text-sky-500',
    requiresLookup: true,
    seoTitle: 'YouTube Dislike Viewer — Check Like / Dislike Ratio Free | ChannelDesk',
    seoDescription: 'Check a YouTube video’s likes, community-estimated dislikes, and average rating via ReturnYouTubeDislike — zero extensions needed.',
    keywords: ['youtube dislike viewer', 'check youtube dislikes', 'youtube like dislike ratio'],
    howTo: ['Paste any public YouTube video or Short URL.', 'Click Check Ratio to fetch live community data.'],
    accuracyNote: 'Dislike counts are third-party estimates from ReturnYouTubeDislike (YouTube removed public dislike counts in 2021).',
    faq: [
      { q: 'Are dislikes exact?', a: 'No — YouTube hides real dislikes privately. This tool clearly labels them as ReturnYouTubeDislike community estimates.' },
    ],
  },
  {
    slug: 'youtube-thumbnail-downloader',
    name: 'Thumbnail Downloader',
    shortDesc: 'Preview and save real maxres, SD, HQ & MQ thumbnails for any public video.',
    categories: ['media', 'extractors'],
    sourceBadge: 'Live Public Data',
    iconKey: 'download',
    iconColor: 'text-rose-500',
    seoTitle: 'YouTube Thumbnail Downloader — Full HD 1280×720 Cover Saver | ChannelDesk',
    seoDescription: 'Download public YouTube video and Short thumbnails in MaxRes (1280×720), SD, HQ, and MQ quality directly with zero watermarks or ads.',
    keywords: ['youtube thumbnail downloader', 'download youtube cover image', 'hd youtube thumbnail saver'],
    howTo: ['Paste any YouTube video or Short link.', 'Pick the highest resolution that loads cleanly and click Download.'],
    accuracyNote: 'Fetches directly from YouTube’s official image CDN (i.ytimg.com). Not every older video has a maxresdefault image.',
    faq: [
      { q: 'What size is MaxRes?', a: '1280×720 pixels (16:9 HD JPG) — YouTube’s standard high-resolution thumbnail format.' },
    ],
  },
  {
    slug: 'youtube-thumbnail-resizer',
    name: 'Thumbnail & Banner Resizer',
    shortDesc: 'Resize images to exact YouTube sizes with TV, Desktop & Phone safe-zone guides.',
    categories: ['media'],
    sourceBadge: 'Exact Formula',
    iconKey: 'image',
    iconColor: 'text-fuchsia-500',
    seoTitle: 'YouTube Thumbnail & Banner Resizer — Safe Zone Guides | ChannelDesk',
    seoDescription: 'Resize YouTube thumbnails (1280×720), Short covers (1080×1920), banners (2560×1440), and avatars (800×800) with live safe-zone crop guides offline.',
    keywords: ['youtube banner resizer', 'youtube thumbnail resizer', 'youtube banner safe zone'],
    howTo: ['Load any PNG/JPG image or drag it onto the canvas.', 'Pick your target preset (Banner, Thumbnail, Short Cover, or Avatar) and adjust Zoom.', 'Export exact-size PNG directly on your device.'],
    accuracyNote: 'Uses YouTube’s documented safe dimensions: 2560×1440 banner (1546×423 all-device safe area) and 1280×720 thumbnail.',
    faq: [
      { q: 'Is my image uploaded anywhere?', a: 'No — resizing runs 100% locally in your browser/desktop canvas.' },
    ],
  },
  {
    slug: 'youtube-timestamp-link-generator',
    name: 'Links, Embed & RSS Builders',
    shortDesc: 'Create exact jump-to-time links, privacy embed codes, and UC/PL RSS feed URLs.',
    categories: ['links'],
    sourceBadge: 'Exact Formula',
    iconKey: 'link',
    iconColor: 'text-amber-500',
    seoTitle: 'YouTube Timestamp Link, Embed Code & RSS Feed Generator | ChannelDesk',
    seoDescription: 'Generate YouTube jump-to-time links, responsive privacy-enhanced embed HTML snippets, and channel/playlist RSS feed links in seconds.',
    keywords: ['youtube timestamp link generator', 'youtube embed code generator', 'youtube rss feed generator'],
    howTo: ['Paste your YouTube video link or Channel/Playlist ID.', 'Adjust start minute/second or embed dimensions.', 'Copy the ready-made output in 1 click.'],
    accuracyNote: 'Deterministic URL/HTML formatting using YouTube’s documented ?t=Ns, youtube-nocookie.com/embed/, and feeds/videos.xml patterns.',
    faq: [
      { q: 'Why use privacy-enhanced embeds?', a: 'youtube-nocookie.com avoids storing viewing cookies until the visitor clicks Play.' },
    ],
  },
  {
    slug: 'youtube-apa-citation-generator',
    name: 'APA Video Citation Generator',
    shortDesc: 'Format clean APA 7 credit lines for YouTube videos in blogs, articles & reports.',
    categories: ['links'],
    sourceBadge: 'Exact Formula',
    iconKey: 'quote',
    iconColor: 'text-indigo-500',
    seoTitle: 'YouTube APA Citation Generator — Free Video Credit Builder | ChannelDesk',
    seoDescription: 'Create clean APA 7 citations for any YouTube video in seconds with channel name, upload date, exact title, and URL.',
    keywords: ['youtube apa citation generator', 'cite youtube video apa 7', 'youtube credit generator'],
    howTo: ['Enter the channel name, upload date, video title, and video URL.', 'Copy the finished APA 7 citation line.'],
    accuracyNote: 'Follows standard APA 7 format: Channel. (Year, Month Day). Title [Video]. YouTube. URL.',
    faq: [
      { q: 'Does it work offline?', a: 'Yes — instant local formatting with zero network calls.' },
    ],
  },
  {
    slug: 'youtube-chapters-formatter',
    name: 'Chapters Formatter & Validator',
    shortDesc: 'Sort, dedupe, and validate YouTube video chapters (00:00 start, 3+ chapters, 10s gap).',
    categories: ['seo', 'links'],
    sourceBadge: 'Exact Formula',
    iconKey: 'chapters',
    iconColor: 'text-sky-500',
    featured: true,
    seoTitle: 'YouTube Chapters Generator & Validator — Clean Timestamps Free | ChannelDesk',
    seoDescription: 'Paste rough timestamps to auto-sort, remove duplicates, and validate YouTube chapter rules (00:00 start, 3+ sections, 10-second spacing) offline.',
    keywords: ['youtube chapters generator', 'youtube timestamp formatter', 'youtube chapters validator'],
    howTo: ['Paste one rough timestamp per line.', 'Fix any flagged 00:00 or 10-second spacing warnings.', 'Click Copy Chapters and paste into your description.'],
    accuracyNote: 'Checks YouTube’s official documented chapter rules locally — zero uploads, instant sorting.',
    faq: [{ q: 'Why aren’t my chapters showing on YouTube?', a: 'YouTube requires starting at 00:00, at least 3 chapters, ascending order, and at least 10 seconds between each.' }],
  },
  {
    slug: 'youtube-tag-cleaner',
    name: 'Tag Cleaner & 500-Char Counter',
    shortDesc: 'Clean messy tag lists, strip #, remove duplicates, and fit YouTube’s exact 500-char limit.',
    categories: ['seo', 'extractors'],
    sourceBadge: 'Exact Formula',
    iconKey: 'clean',
    iconColor: 'text-violet-500',
    seoTitle: 'YouTube Tag Cleaner & 500-Character Counter — Dedupe Free | ChannelDesk',
    seoDescription: 'Remove duplicate YouTube tags, strip # symbols, trim spaces, and see exactly which tags fit inside YouTube’s 500-character limit.',
    keywords: ['youtube tag cleaner', 'youtube tag counter', 'youtube 500 char tag limit'],
    howTo: ['Paste comma- or newline-separated tags.', 'Toggle Strip # symbols or Lowercase as needed.', 'Click Copy All to grab only tags that fit in 500 chars.'],
    accuracyNote: 'Runs 100% locally with exact character counting so YouTube Studio accepts your tag list cleanly.',
    faq: [{ q: 'Does capitalization matter for YouTube tags?', a: 'No — YouTube treats tags case-insensitively, so duplicates with different casing just waste characters.' }],
  },
  {
    slug: 'youtube-qr-code-generator',
    name: 'YouTube QR Code Generator',
    shortDesc: 'Create scannable PNG & SVG QR codes for any channel, video, Short, or subscribe link.',
    categories: ['links', 'media'],
    sourceBadge: 'Exact Formula',
    iconKey: 'qr',
    iconColor: 'text-cyan-500',
    featured: true,
    seoTitle: 'YouTube QR Code Generator — Free PNG & SVG Download | ChannelDesk',
    seoDescription: 'Generate crisp, watermark-free PNG and SVG QR codes for any YouTube channel, video, or Short link instantly in your browser with custom colors.',
    keywords: ['youtube qr code generator', 'qr code for youtube channel', 'free youtube qr svg'],
    howTo: ['Paste any YouTube channel, video, or Short URL.', 'Adjust export size, border, and colors.', 'Download high-res PNG or lossless SVG.'],
    accuracyNote: 'Generated locally with ISO-standard QR encoding (Error Correction M) — scans cleanly on any phone.',
    faq: [{ q: 'Do these QR codes expire?', a: 'Never — they encode your YouTube URL directly with zero redirect trackers.' }],
  },
  {
    slug: 'youtube-feed-mockup',
    name: 'Title & Thumbnail Feed Preview',
    shortDesc: 'Preview how your title and thumbnail look on Desktop and Mobile before publishing.',
    categories: ['media', 'seo'],
    sourceBadge: 'Exact Formula',
    iconKey: 'feed',
    iconColor: 'text-rose-500',
    seoTitle: 'YouTube Thumbnail & Title Preview Tool — Desktop & Mobile Mockup | ChannelDesk',
    seoDescription: 'Upload your thumbnail and test title truncation in a realistic YouTube Desktop or Mobile feed card locally before you publish.',
    keywords: ['youtube thumbnail preview', 'youtube title tester', 'youtube feed mockup'],
    howTo: ['Upload a draft 16:9 thumbnail image.', 'Type your video title, channel name, and duration.', 'Toggle Desktop and Mobile to check truncation.'],
    accuracyNote: 'Runs 100% locally in your browser — draft thumbnails are never uploaded anywhere.',
    faq: [{ q: 'What title length avoids cutting off on mobile?', a: 'Keep your main hook inside the first 55–60 characters so mobile feeds display it cleanly.' }],
  },
  {
    slug: 'youtube-comment-generator',
    name: 'YouTube Comment Mockup Maker',
    shortDesc: 'Build clean PNG comment cards for tutorials, edits, and thumbnail mockups locally.',
    categories: ['media'],
    sourceBadge: 'Exact Formula',
    iconKey: 'comment',
    iconColor: 'text-sky-500',
    seoTitle: 'YouTube Comment Generator — Free PNG Mockup Creator | ChannelDesk',
    seoDescription: 'Design crisp YouTube-style comment mockup PNGs with custom avatar, handle, likes, verified badge, and creator heart — zero watermarks.',
    keywords: ['youtube comment generator', 'fake youtube comment mockup', 'youtube comment png maker'],
    howTo: ['Enter the handle, text, likes, and optional avatar image.', 'Toggle verified badge or creator heart.', 'Click Export PNG for a clean watermark-free image.'],
    accuracyNote: 'Mockup tool for tutorials, thumbnails, and video edits only — clearly never a real YouTube screenshot.',
    faq: [{ q: 'Does it add a watermark?', a: 'No — exported PNGs are completely clean and stay 100% private on your device.' }],
  },
];

export function findToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOL_CATALOG.find((t) => t.slug === slug);
}

export function getRelatedTools(tool: ToolDefinition, limit = 6): ToolDefinition[] {
  return TOOL_CATALOG.filter((t) => t.slug !== tool.slug)
    .map((t) => ({
      tool: t,
      overlap: t.categories.filter((c) => tool.categories.includes(c)).length + (t.featured ? 0.5 : 0),
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, limit)
    .map((x) => x.tool);
}
