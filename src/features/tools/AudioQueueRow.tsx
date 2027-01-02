import { CheckCircle2, Download, Loader2, Trash2 } from 'lucide-react';
import { Select, type SelectOption } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import {
  formatBytes,
  formatDuration,
  type AudioConvertResult,
  type AudioOutputFormat,
  type ChannelMode,
  type Mp3Bitrate,
  type WavBitDepth,
} from '@/lib/audioConverter';

export interface AudioItemSettings {
  format: AudioOutputFormat;
  wavDepth: WavBitDepth;
  mp3Bitrate: Mp3Bitrate;
  sampleRate: string;
  channels: ChannelMode;
  normalize: boolean;
  trimStart: string;
  trimEnd: string;
}

export interface QueueAudio {
  id: string;
  file: File;
  status: 'pending' | 'working' | 'done' | 'error';
  progress: number;
  stage: string;
  settings: AudioItemSettings;
  result?: AudioConvertResult;
  resultUrl?: string;
  error?: string;
}

export const WAV_DEPTH_OPTIONS: SelectOption[] = [
  { value: '16', label: '16-bit PCM (Standard)' },
  { value: '24', label: '24-bit PCM (Studio quality)' },
];

export const BITRATE_OPTIONS: SelectOption[] = [
  { value: '128', label: '128 kbps (Small voice)' },
  { value: '192', label: '192 kbps (Balanced)' },
  { value: '256', label: '256 kbps (High quality)' },
  { value: '320', label: '320 kbps (Max quality)' },
];

export const SAMPLE_RATE_OPTIONS: SelectOption[] = [
  { value: 'keep', label: 'Keep original' },
  { value: '48000', label: '48,000 Hz (YouTube / Video)' },
  { value: '44100', label: '44,100 Hz (Music / CD)' },
  { value: '22050', label: '22,050 Hz (Small voice)' },
];

export const CHANNEL_OPTIONS: SelectOption[] = [
  { value: 'keep', label: 'Keep original' },
  { value: 'stereo', label: 'Stereo (2 channels)' },
  { value: 'mono', label: 'Mono (1 channel, smaller)' },
];

export function AudioQueueRow({
  item,
  busy,
  customMode,
  formatOptions,
  onPatchSettings,
  onDownload,
  onRemove,
}: {
  item: QueueAudio;
  busy: boolean;
  customMode: boolean;
  formatOptions: SelectOption[];
  onPatchSettings: (patch: Partial<AudioItemSettings>) => void;
  onDownload: () => void;
  onRemove: () => void;
}) {
  const s = item.settings;
  const showBitrate = s.format === 'mp3' || s.format === 'm4a' || s.format === 'ogg' || s.format === 'opus';
  const diffPct =
    item.result && item.file.size > 0
      ? Math.round(((item.result.outputSize - item.file.size) / item.file.size) * 100)
      : null;

  return (
    <div className="p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-foreground truncate">{item.result?.filename ?? item.file.name}</div>
          <div className="text-[0.65625rem] font-mono text-muted-foreground">
            {formatBytes(item.file.size)}
            {item.result && (
              <>
                {' -> '}
                <strong className="text-foreground">{formatBytes(item.result.outputSize)}</strong>
                {diffPct !== null && ` (${diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`})`}
                {item.result.durationSeconds > 0 && ` · ${formatDuration(item.result.durationSeconds)}`}
                {item.result.sampleRate > 0 && ` · ${item.result.sampleRate.toLocaleString()} Hz`}
                {item.result.channels === 1 ? ' · Mono' : item.result.channels === 2 ? ' · Stereo' : ''}
              </>
            )}
            {item.status === 'pending' && !item.error && ' · Ready'}
            {item.error && <span className="text-destructive ml-1">{item.error}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {item.status === 'working' && (
            <span className="inline-flex items-center gap-1.5 text-[0.65625rem] font-mono text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> {item.progress}%
            </span>
          )}
          {item.status === 'done' && (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <button
                type="button"
                onClick={onDownload}
                className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1 cursor-pointer active:scale-[0.985] transition-transform"
              >
                <Download className="w-3 h-3 shrink-0" /> Save
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onRemove}
            aria-label={`Remove ${item.file.name}`}
            className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-accent flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {customMode && (
        <div className="rounded-lg border border-border bg-background/70 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Format</span>
              <Select
                ariaLabel={`Format for ${item.file.name}`}
                value={s.format}
                onValueChange={(v) => onPatchSettings({ format: v as AudioOutputFormat })}
                options={formatOptions}
                className="w-full h-8"
              />
            </label>
            {s.format === 'wav' ? (
              <label className="block space-y-1">
                <span className="text-[0.625rem] text-muted-foreground">Bit Depth</span>
                <Select
                  ariaLabel={`Bit depth for ${item.file.name}`}
                  value={String(s.wavDepth)}
                  onValueChange={(v) => onPatchSettings({ wavDepth: Number(v) as WavBitDepth })}
                  options={WAV_DEPTH_OPTIONS}
                  className="w-full h-8"
                />
              </label>
            ) : showBitrate ? (
              <label className="block space-y-1">
                <span className="text-[0.625rem] text-muted-foreground">Bitrate</span>
                <Select
                  ariaLabel={`Bitrate for ${item.file.name}`}
                  value={String(s.mp3Bitrate)}
                  onValueChange={(v) => onPatchSettings({ mp3Bitrate: Number(v) as Mp3Bitrate })}
                  options={BITRATE_OPTIONS}
                  className="w-full h-8"
                />
              </label>
            ) : (
              <div className="space-y-1">
                <span className="block text-[0.625rem] text-muted-foreground">Compression</span>
                <div className="h-8 px-2 rounded-md border border-border bg-secondary/50 flex items-center text-[0.65625rem] text-muted-foreground">
                  Lossless FLAC
                </div>
              </div>
            )}
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Sample Rate</span>
              <Select
                ariaLabel={`Sample rate for ${item.file.name}`}
                value={s.sampleRate}
                onValueChange={(v) => onPatchSettings({ sampleRate: v })}
                options={SAMPLE_RATE_OPTIONS}
                className="w-full h-8"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Channels</span>
              <Select
                ariaLabel={`Channels for ${item.file.name}`}
                value={s.channels}
                onValueChange={(v) => onPatchSettings({ channels: v as ChannelMode })}
                options={CHANNEL_OPTIONS}
                className="w-full h-8"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Trim Start (s)</span>
              <input
                value={s.trimStart}
                onChange={(e) => onPatchSettings({ trimStart: e.target.value.replace(/[^\d.]/g, '') })}
                placeholder="0"
                className="w-full h-8 px-2.5 rounded-md bg-background border border-input font-mono text-foreground"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Trim End (s)</span>
              <input
                value={s.trimEnd}
                onChange={(e) => onPatchSettings({ trimEnd: e.target.value.replace(/[^\d.]/g, '') })}
                placeholder="Full clip"
                className="w-full h-8 px-2.5 rounded-md bg-background border border-input font-mono text-foreground"
              />
            </label>
            <div className="h-8 px-2.5 rounded-md border border-border bg-background flex items-center justify-between gap-2">
              <span className="text-[0.65625rem] text-foreground">Normalize (-1 dB)</span>
              <Switch
                checked={s.normalize}
                onCheckedChange={(v) => onPatchSettings({ normalize: v })}
                ariaLabel={`Normalize ${item.file.name}`}
              />
            </div>
          </div>
        </div>
      )}

      {item.status === 'working' && (
        <div className="space-y-1">
          <div className="text-[0.65625rem] text-muted-foreground">{item.stage}</div>
          <div className="h-1 rounded-full bg-secondary overflow-hidden">
            <div className="h-full bg-foreground transition-all" style={{ width: `${item.progress}%` }} />
          </div>
        </div>
      )}

      {item.resultUrl && <audio controls src={item.resultUrl} className="w-full h-9" />}
    </div>
  );
}
