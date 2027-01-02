/**
 * Living Transparency & Privacy Registry (Rule 04).
 * Powers `/transparency` ("How It Works & Privacy").
 * Progressively update this file whenever adding a feature or outbound network call.
 */

export interface NetworkActivity {
  id: string;
  feature: string;
  trigger: string;
  hosts: string[];
  dataSent: string;
  dataReceived: string;
  loginRequired: 'No' | 'Optional' | 'Yes';
  desktopOnly: boolean;
}

export interface CapabilityRow {
  feature: string;
  web: boolean;
  desktop: boolean;
  note: string;
}

export const PRIVACY_PROMISES = [
  {
    title: 'Zero Background Tracking',
    detail: 'No analytics, crash spies, ads, or silent requests when you open the app.',
  },
  {
    title: 'No Login or Cookies Needed',
    detail: 'We never ask for your Google password, session cookies, or private account tokens.',
  },
  {
    title: 'Files Stay on Your Drive',
    detail: 'Your channels, scripts, cover images, and notes live only in the folder you pick.',
  },
  {
    title: 'On-Demand Network Only',
    detail: 'The app only contacts the internet right when you click a button that needs public data.',
  },
] as const;

export const NETWORK_ACTIVITIES: NetworkActivity[] = [
  {
    id: 'channel-import',
    feature: 'Import Channel / Refresh Stats',
    trigger: 'Only when you click "Import from YouTube" or "Refresh"',
    hosts: ['www.youtube.com', 'i.ytimg.com', 'yt3.googleusercontent.com'],
    dataSent: 'The public @handle or video ID you entered',
    dataReceived: 'Public name, banner, photo, upload list, titles, tags, dates, views, likes & length',
    loginRequired: 'No',
    desktopOnly: true,
  },
  {
    id: 'rss-fallback',
    feature: 'Channel Feed Fallback',
    trigger: 'Only if a channel upload page returns no video list',
    hosts: ['www.youtube.com/feeds/videos.xml'],
    dataSent: 'Public channel ID (UC...)',
    dataReceived: 'Latest 15 public video IDs from YouTube’s official feed',
    loginRequired: 'No',
    desktopOnly: true,
  },
  {
    id: 'public-lookup-helper',
    feature: 'Tag Extractor, Video Data, Channel ID & Monetization Signal',
    trigger: 'Only when you click Extract / Inspect / Find / Check',
    hosts: ['www.youtube.com', 'i.ytimg.com', '/api/yt-lookup (Web fallback)', 'Optional ChannelDesk Helper extension'],
    dataSent: 'The public video URL, 11-character video ID, or @handle you entered',
    dataReceived: 'Real public tags, channel ID, stats, upload date, category, keywords & ad-slot clues',
    loginRequired: 'No',
    desktopOnly: false,
  },
  {
    id: 'search-ideas',
    feature: 'Search Topic Ideas',
    trigger: 'Only when you click "Find Ideas" inside Creator Tools',
    hosts: ['suggestqueries.google.com'],
    dataSent: 'The keyword phrase you typed',
    dataReceived: 'Public YouTube search autocomplete phrases',
    loginRequired: 'No',
    desktopOnly: false,
  },
  {
    id: 'dislike-viewer',
    feature: 'Public Like / Dislike Estimator',
    trigger: 'Only when you click "Check Ratio" on a video link',
    hosts: ['returnyoutubedislikeapi.com'],
    dataSent: 'The 11-character YouTube video ID',
    dataReceived: 'Community-estimated likes, dislikes & average rating',
    loginRequired: 'No',
    desktopOnly: false,
  },
  {
    id: 'audio-full-engine',
    feature: 'Audio Converter — Full Engine (One-Time Download)',
    trigger: 'Only if you switch Engine to "Full Engine" and click Convert',
    hosts: ['cdn.jsdelivr.net'],
    dataSent: 'Nothing — downloads the local WebAssembly audio engine files only',
    dataReceived: 'Local offline audio engine (~30 MB, cached by your browser; your audio files NEVER leave your device)',
    loginRequired: 'No',
    desktopOnly: false,
  },
  {
    id: 'thumb-download',
    feature: 'Cover Image Downloader',
    trigger: 'Only when you click "Fetch Cover" on a video link',
    hosts: ['i.ytimg.com'],
    dataSent: 'The 11-character YouTube video ID',
    dataReceived: 'Public high-resolution cover image (JPG)',
    loginRequired: 'No',
    desktopOnly: true,
  },
];

export const OFFLINE_FEATURES = [
  'Dashboard KPIs, charts & click-to-drill-down panel',
  'Content Board (Kanban, List, Calendar, Archive)',
  'Edit Drawer, Scripts, Review Notes & 1-click Copy',
  'Hashtag Purity & Posting-Window Insights',
  'Calculators, SEO Score Checker & Policy Pre-Check',
  'YouTube Studio Report Viewer (.csv stays local)',
  'Image Resizer, Audio Converter (MP3 ↔ WAV) & All 6 Export Formats (Notion, Sheets, Excel, PDF, Text, Backup)',
  'Theme Studio (saved only in your browser/app)',
] as const;

export const CAPABILITY_MATRIX: CapabilityRow[] = [
  { feature: 'Dashboard, Charts & Drill-Down', web: true, desktop: true, note: 'Runs locally on loaded data' },
  { feature: 'Content Board & Edit Drawer', web: true, desktop: true, note: 'Instant drag, reorder & copy' },
  { feature: 'Theme Studio & Dark/Light Mode', web: true, desktop: true, note: 'Saved in local preferences' },
  { feature: 'Exports (Notion, Sheets, Excel, PDF)', web: true, desktop: true, note: 'No cloud login required' },
  { feature: 'Offline Creator Tools & Studio Reports', web: true, desktop: true, note: 'Zero internet calls' },
  { feature: 'Automatic 2-Way Folder Sync', web: false, desktop: true, note: 'Watches Google Drive / local disk' },
  { feature: 'Import Channel by @handle & Refresh', web: false, desktop: true, note: 'Browsers block reading YouTube pages' },
  { feature: 'Tag Extractor, Video Data & Channel ID Lookup', web: true, desktop: true, note: 'Desktop direct via Rust; Web via Browser Helper extension (home IP, $0/mo) or /api/yt-lookup fallback' },
{ feature: 'Search Ideas & Dislike Ratio', web: true, desktop: true, note: 'Zero login; optional Web helper caches 5 min' },
{ feature: 'Direct Folder Edit (Chrome / Edge)', web: true, desktop: true, note: 'No server uploads — stays on your drive' },
  { feature: 'Attach Local Files & Recycle Bin Restore', web: false, desktop: true, note: 'Moves real folders on your PC' },
];
