import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Save, X } from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import { Select } from '@/components/ui/Select';
import {
  ContentItemMetaSchema,
  STATUS_LABELS,
  STATUS_ORDER,
  type ChannelMeta,
  type ContentItemMeta,
  type ContentStatus,
  type DiscoveredItem,
} from '@/lib/schemas';
import {
  buildFullDescription,
  countTagsChars,
  DESC_LIMIT,
  TAGS_CHAR_LIMIT,
  TITLE_LIMIT,
  validateChapters,
} from '@/lib/readiness';
import { normalizeHashtag, splitCsvTokens } from '@/lib/utils';

export function MetadataTab({
  item,
  channel,
  onSave,
}: {
  item: DiscoveredItem;
  channel?: ChannelMeta;
  onSave: (meta: ContentItemMeta) => Promise<ContentItemMeta>;
}) {
  const [draft, setDraft] = useState<ContentItemMeta>(item.meta);
  const [tagInput, setTagInput] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(item.meta);
  }, [item.slug, item.meta.updatedAt]);

  const tagChars = countTagsChars(draft.tags);
  const chapterCheck = validateChapters(draft.description);

  const addTags = () => {
    const incoming = splitCsvTokens(tagInput);
    if (incoming.length === 0) return;
    setDraft((d) => ({ ...d, tags: Array.from(new Set([...d.tags, ...incoming])) }));
    setTagInput('');
  };

  const addHashtags = () => {
    const incoming = hashInput.split(/[\s,]+/).map(normalizeHashtag).filter(Boolean);
    if (incoming.length === 0) return;
    setDraft((d) => ({ ...d, hashtags: Array.from(new Set([...d.hashtags, ...incoming])) }));
    setHashInput('');
  };

  const handleSave = async () => {
    setError(null);
    const cleaned = {
      ...draft,
      publishedUrl: draft.publishedUrl?.trim() ? draft.publishedUrl.trim() : null,
      scheduledFor: draft.scheduledFor?.trim() ? draft.scheduledFor.trim() : null,
    };
    const parsed = ContentItemMetaSchema.safeParse(cleaned);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(' · '));
      return;
    }
    setSaving(true);
    try {
      await onSave(parsed.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed saving meta.json');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-5 text-xs">
      {error && <div className="p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-200">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-4">
        <label className="block space-y-1">
          <span className="flex justify-between text-ink-secondary">
            <span>Title</span>
            <span className={`font-mono ${draft.title.length > TITLE_LIMIT ? 'text-red-400' : 'text-ink-muted'}`}>
              {draft.title.length}/{TITLE_LIMIT}
            </span>
          </span>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="w-full h-9 px-3 rounded-md bg-canvas border border-border-subtle"
          />
        </label>
        <div className="space-y-1">
          <span className="text-ink-secondary block">Status</span>
          <Select
            value={draft.status}
            onValueChange={(v) => setDraft({ ...draft, status: v as ContentStatus })}
            ariaLabel="Metadata status"
            className="w-full h-9"
            options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-ink-secondary">
          <span>Description (supports chapters like <code>00:00 Intro</code>)</span>
          <div className="flex items-center gap-3">
            {channel?.defaultDescriptionFooter && (
              <button
                type="button"
                onClick={() => setDraft({ ...draft, description: buildFullDescription(draft.description, channel) })}
                className="text-[11px] text-sky-300 hover:underline cursor-pointer"
              >
                + Append channel footer
              </button>
            )}
            <span className={`font-mono ${draft.description.length > DESC_LIMIT ? 'text-red-400' : 'text-ink-muted'}`}>
              {draft.description.length}/{DESC_LIMIT}
            </span>
          </div>
        </div>
        <textarea
          rows={7}
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          className="w-full p-3 rounded-md bg-canvas border border-border-subtle font-mono text-[11.5px] leading-relaxed"
        />
        {chapterCheck.chapters.length > 0 && (
          <div className="rounded-md bg-canvas border border-border-subtle p-2.5 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-medium">
              {chapterCheck.issues.length === 0 ? (
                <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {chapterCheck.chapters.length} valid chapters detected</>
              ) : (
                <><AlertTriangle className="w-3.5 h-3.5 text-amber-300" /> Chapter issues</>
              )}
            </div>
            {chapterCheck.issues.map((iss) => (
              <div key={iss} className="text-amber-200">{iss}</div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-ink-secondary">
          <span>Tags</span>
          <span className={`font-mono ${tagChars > TAGS_CHAR_LIMIT ? 'text-red-400' : 'text-ink-muted'}`}>
            {tagChars}/{TAGS_CHAR_LIMIT} chars
          </span>
        </div>
        <div className="flex gap-2">
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTags(); } }}
            placeholder="Add tags (comma separated)"
            className="flex-1 h-8 px-3 rounded-md bg-canvas border border-border-subtle"
          />
          <button type="button" onClick={addTags} className="h-8 px-3 rounded-md bg-elevated border border-border-subtle inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
          {channel && channel.defaultTags.length > 0 && (
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, tags: Array.from(new Set([...d.tags, ...channel.defaultTags])) }))}
              className="h-8 px-3 rounded-md border border-border-subtle text-sky-300 hover:bg-white/[0.04] cursor-pointer"
            >
              + Channel defaults
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {draft.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-elevated border border-border-subtle">
              {tag}
              <button type="button" aria-label={`Remove ${tag}`} onClick={() => setDraft((d) => ({ ...d, tags: d.tags.filter((t) => t !== tag) }))} className="text-ink-muted hover:text-white cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-ink-secondary block">Hashtags</span>
        <div className="flex gap-2">
          <input
            value={hashInput}
            onChange={(e) => setHashInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHashtags(); } }}
            placeholder="#HindiStories #Mystery"
            className="flex-1 h-8 px-3 rounded-md bg-canvas border border-border-subtle"
          />
          <button type="button" onClick={addHashtags} className="h-8 px-3 rounded-md bg-elevated border border-border-subtle inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {draft.hashtags.map((h) => (
            <span key={h} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-200">
              {h}
              <button type="button" onClick={() => setDraft((d) => ({ ...d, hashtags: d.hashtags.filter((x) => x !== h) }))} className="cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1">
          <span className="text-ink-secondary block">Audience (Made for Kids)</span>
          <Select
            value={draft.madeForKids === null ? 'unset' : draft.madeForKids ? 'yes' : 'no'}
            onValueChange={(v) => setDraft({ ...draft, madeForKids: v === 'unset' ? null : v === 'yes' })}
            ariaLabel="Made for Kids"
            className="w-full h-9"
            options={[
              { value: 'unset', label: 'Unset (Required before upload)' },
              { value: 'no', label: 'No, not made for kids' },
              { value: 'yes', label: 'Yes, made for kids' },
            ]}
          />
        </div>
        <label className="block space-y-1">
          <span className="text-ink-secondary">Category</span>
          <input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className="w-full h-9 px-3 rounded-md bg-canvas border border-border-subtle" />
        </label>
        <label className="block space-y-1">
          <span className="text-ink-secondary">Language</span>
          <input value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })} className="w-full h-9 px-3 rounded-md bg-canvas border border-border-subtle" />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <span className="text-ink-secondary block">Scheduled Publish Date</span>
          <DatePicker
            ariaLabel="Scheduled Publish Date"
            value={draft.scheduledFor}
            onChange={(next) => setDraft({ ...draft, scheduledFor: next })}
          />
        </div>
        <label className="block space-y-1">
          <span className="text-ink-secondary">Published Video URL (optional)</span>
          <input value={draft.publishedUrl ?? ''} onChange={(e) => setDraft({ ...draft, publishedUrl: e.target.value || null })} placeholder="https://youtu.be/..." className="w-full h-9 px-3 rounded-md bg-canvas border border-border-subtle" />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-ink-secondary">Pinned Comment</span>
        <textarea rows={2} value={draft.pinnedComment} onChange={(e) => setDraft({ ...draft, pinnedComment: e.target.value })} className="w-full p-2.5 rounded-md bg-canvas border border-border-subtle" />
      </label>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="h-9 px-5 rounded-md bg-white text-black font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Metadata'}
        </button>
      </div>
    </div>
  );
}
