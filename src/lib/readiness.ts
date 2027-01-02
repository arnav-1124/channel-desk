import type { ChannelMeta, DiscoveredItem } from './schemas';

export interface ChapterEntry {
  time: string;
  seconds: number;
  label: string;
}

export interface ChapterValidation {
  chapters: ChapterEntry[];
  issues: string[];
}

export interface SrtCue {
  index: number;
  start: string;
  end: string;
  text: string;
}

export interface ReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  required: boolean;
  detail: string;
}

export const TITLE_LIMIT = 100;
export const DESC_LIMIT = 5000;
export const TAGS_CHAR_LIMIT = 500;

/** YouTube counts comma-separated tag characters toward the 500-char limit. */
export function countTagsChars(tags: string[]): number {
  return tags
    .map((t) => t.trim())
    .filter(Boolean)
    .join(',')
    .length;
}

/** Parse and validate YouTube-style chapter lines inside a description (e.g. `00:00 Intro`). */
export function validateChapters(description: string): ChapterValidation {
  const lines = description.split(/\r?\n/);
  const chapters: ChapterEntry[] = [];
  const issues: string[] = [];
  const re = /^\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s+(.+?)\s*$/;

  for (const line of lines) {
    const m = line.match(re);
    if (!m) continue;
    const parts = m[1].split(':').map(Number);
    const seconds =
      parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
    chapters.push({ time: m[1], seconds, label: m[2] });
  }

  if (chapters.length === 0) return { chapters, issues };
  if (chapters[0].seconds !== 0) {
    issues.push('First chapter must start at 00:00 for YouTube to enable chapters.');
  }
  if (chapters.length < 3) {
    issues.push('YouTube requires at least 3 chapters.');
  }
  for (let i = 1; i < chapters.length; i++) {
    if (chapters[i].seconds <= chapters[i - 1].seconds) {
      issues.push(`Chapter "${chapters[i].label}" (${chapters[i].time}) must be strictly after ${chapters[i - 1].time}.`);
    }
    if (chapters[i].seconds - chapters[i - 1].seconds < 10) {
      issues.push(`Gap before "${chapters[i].label}" is under 10 seconds.`);
    }
  }
  return { chapters, issues };
}

/** Lightweight SRT / VTT cue parser for live preview & timing sanity checks. */
export function parseSrtCues(raw: string): SrtCue[] {
  const cleaned = raw.replace(/^\uFEFF/, '').replace(/^WEBVTT\s*/i, '').trim();
  if (!cleaned) return [];
  const blocks = cleaned.split(/\r?\n\s*\r?\n/);
  const cues: SrtCue[] = [];
  let autoIdx = 1;
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [start, end] = lines[timeIdx].split('-->').map((s) => s.trim());
    const idxNum = timeIdx > 0 && /^\d+$/.test(lines[0]) ? Number(lines[0]) : autoIdx;
    autoIdx = idxNum + 1;
    cues.push({
      index: idxNum,
      start,
      end,
      text: lines.slice(timeIdx + 1).join(' '),
    });
  }
  return cues;
}

/** Compute full pre-upload readiness checklist for any Video, Short, or Post. */
export function computeReadiness(item: DiscoveredItem): ReadinessCheck[] {
  const { meta, assets, kind, unresolvedNotes } = item;
  const tagChars = countTagsChars(meta.tags);
  const hasVideo = assets.some((a) => a.kind === 'video');
  const hasThumb = assets.some((a) => a.kind === 'thumbnail');
  const hasCaption = assets.some((a) => a.kind === 'caption');
  const hasScript = assets.some((a) => a.kind === 'script');
  const checks: ReadinessCheck[] = [
    {
      id: 'title',
      label: 'Title set (1–100 chars)',
      passed: meta.title.trim().length > 0 && meta.title.length <= TITLE_LIMIT,
      required: true,
      detail: `${meta.title.length}/${TITLE_LIMIT} chars`,
    },
    {
      id: 'description',
      label: kind === 'post' ? 'Post copy written' : 'Description written',
      passed: meta.description.trim().length > 0 && meta.description.length <= DESC_LIMIT,
      required: true,
      detail: `${meta.description.length}/${DESC_LIMIT} chars`,
    },
    {
      id: 'script',
      label: 'Script / notes file present',
      passed: hasScript,
      required: false,
      detail: hasScript ? 'Detected on disk' : 'Add script.md',
    },
    {
      id: 'notes',
      label: 'All review notes resolved',
      passed: unresolvedNotes === 0,
      required: true,
      detail: unresolvedNotes === 0 ? 'Clear' : `${unresolvedNotes} unresolved`,
    },
  ];

  if (kind !== 'post') {
    checks.push(
      {
        id: 'video',
        label: kind === 'short' ? 'Vertical video file (9:16)' : 'Final video file (.mp4/.mov/.webm)',
        passed: hasVideo,
        required: true,
        detail: hasVideo ? `${assets.filter((a) => a.kind === 'video').length} file(s)` : 'Missing video',
      },
      {
        id: 'thumbnail',
        label: 'Thumbnail image ready',
        passed: hasThumb,
        required: kind === 'video',
        detail: hasThumb ? `${assets.filter((a) => a.kind === 'thumbnail').length} image(s)` : 'Missing thumb*.png',
      },
      {
        id: 'captions',
        label: 'Captions file (.srt / .vtt)',
        passed: hasCaption,
        required: kind === 'video',
        detail: hasCaption ? 'Detected on disk' : 'Recommended for reach',
      },
      {
        id: 'tags',
        label: 'Tags set (≤ 500 chars)',
        passed: meta.tags.length > 0 && tagChars <= TAGS_CHAR_LIMIT,
        required: false,
        detail: `${tagChars}/${TAGS_CHAR_LIMIT} chars (${meta.tags.length} tags)`,
      },
      {
        id: 'audience',
        label: 'Audience flag set (Made for Kids)',
        passed: meta.madeForKids !== null,
        required: true,
        detail:
          meta.madeForKids === null
            ? 'Unset (required by YouTube)'
            : meta.madeForKids
              ? 'Yes, made for kids'
              : 'No, not made for kids',
      }
    );
  }
  return checks;
}

/** Merge item description with channel footer (avoiding duplicate append). */
export function buildFullDescription(description: string, channel?: ChannelMeta): string {
  const footer = channel?.defaultDescriptionFooter?.trim() ?? '';
  const body = description.trim();
  if (!footer) return body;
  if (body.includes(footer)) return body;
  return body ? `${body}\n\n${footer}` : footer;
}

/** Build a single copy-paste / exportable Upload Pack text file. */
export function buildUploadPackText(item: DiscoveredItem, channel?: ChannelMeta): string {
  const { meta } = item;
  const fullDesc = buildFullDescription(meta.description, channel);
  const audience =
    meta.madeForKids === null ? 'UNSET' : meta.madeForKids ? 'Yes, made for kids' : 'No, not made for kids';
  const lines = [
    `=== CHANNELDESK UPLOAD PACK ===`,
    `Channel: ${channel?.name ?? meta.channelSlug}${channel?.handle ? ` (${channel.handle})` : ''}`,
    `Kind: ${meta.kind.toUpperCase()}`,
    `Status: ${meta.status.toUpperCase()}`,
    `Category: ${meta.category}`,
    `Language: ${meta.language}`,
    `Audience: ${audience}`,
    meta.scheduledFor ? `Scheduled: ${meta.scheduledFor}` : '',
    '',
    `--- TITLE (${meta.title.length}/${TITLE_LIMIT}) ---`,
    meta.title,
    '',
    `--- DESCRIPTION ---`,
    fullDesc,
    '',
    `--- HASHTAGS ---`,
    meta.hashtags.join(' '),
    '',
    `--- TAGS (${countTagsChars(meta.tags)}/${TAGS_CHAR_LIMIT}) ---`,
    meta.tags.join(', '),
    '',
    `--- PINNED COMMENT ---`,
    meta.pinnedComment,
    '',
    `--- FOLDER ---`,
    item.folderPath,
  ];
  return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n').trim() + '\n';
}
