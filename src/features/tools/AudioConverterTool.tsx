import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  AudioLines,
  Cpu,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Select, type SelectOption } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import {
  AUDIO_FORMATS,
  convertAudioFile,
  isFormatSupportedByEngine,
  type AudioEngineMode,
  type AudioOutputFormat,
  type ChannelMode,
  type Mp3Bitrate,
  type WavBitDepth,
} from '@/lib/audioConverter';
import { buildZipBlobFromBlobs } from '@/lib/zipBuilder';
import {
  AudioQueueRow,
  BITRATE_OPTIONS,
  CHANNEL_OPTIONS,
  SAMPLE_RATE_OPTIONS,
  WAV_DEPTH_OPTIONS,
  type AudioItemSettings,
  type QueueAudio,
} from './AudioQueueRow';

type BatchMode = 'same' | 'custom';

export function AudioConverterTool() {
  const { notify } = useWorkspace();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<QueueAudio[]>([]);
  const [batchMode, setBatchMode] = useState<BatchMode>('same');
  const [engine, setEngine] = useState<AudioEngineMode>('fast');
  const [shared, setShared] = useState<AudioItemSettings>({
    format: 'wav',
    wavDepth: 16,
    mp3Bitrate: 192,
    sampleRate: 'keep',
    channels: 'keep',
    normalize: false,
    trimStart: '',
    trimEnd: '',
  });
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const tracked = urlsRef.current;
    return () => {
      for (const u of tracked) URL.revokeObjectURL(u);
      tracked.clear();
    };
  }, []);

  const hasVideoFile = items.some(
    (it) => it.file.type.startsWith('video/') || /\.(mp4|mkv|mov|avi|webm)$/i.test(it.file.name),
  );

  const formatOptions = useMemo<SelectOption[]>(
    () =>
      AUDIO_FORMATS.map((f) => {
        const disabled = engine === 'fast' && !f.fastSupported;
        return { value: f.id, label: f.label, disabled, hint: disabled ? 'Full Engine' : undefined };
      }),
    [engine],
  );

  const patchShared = (patch: Partial<AudioItemSettings>) => setShared((prev) => ({ ...prev, ...patch }));

  const patchItemSettings = (id: string, patch: Partial<AudioItemSettings>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, settings: { ...it.settings, ...patch } } : it)),
    );
  };

  const handleEngineChange = (next: AudioEngineMode) => {
    setEngine(next);
    if (next === 'fast') {
      if (!isFormatSupportedByEngine(shared.format, 'fast')) patchShared({ format: 'wav' });
      setItems((prev) =>
        prev.map((it) =>
          isFormatSupportedByEngine(it.settings.format, 'fast')
            ? it
            : { ...it, settings: { ...it.settings, format: 'wav' } },
        ),
      );
    }
  };

  const handleBatchModeChange = (next: BatchMode) => {
    if (next === 'custom' && batchMode === 'same') {
      setItems((prev) => prev.map((it) => ({ ...it, settings: { ...shared } })));
    }
    setBatchMode(next);
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    let defaultFormat = shared.format;
    if (items.length === 0 && fileList.length === 1) {
      if (/\.wav$/i.test(fileList[0].name)) {
        defaultFormat = 'mp3';
        patchShared({ format: 'mp3' });
      } else if (/\.mp3$/i.test(fileList[0].name)) {
        defaultFormat = 'wav';
        patchShared({ format: 'wav' });
      }
    }
    const incoming: QueueAudio[] = Array.from(fileList).map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      status: 'pending',
      progress: 0,
      stage: 'Ready',
      settings: { ...shared, format: defaultFormat },
    }));
    setItems((prev) => [...prev, ...incoming]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.resultUrl) {
        URL.revokeObjectURL(target.resultUrl);
        urlsRef.current.delete(target.resultUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u);
    urlsRef.current.clear();
    setItems([]);
  };

  const handleConvertAll = async () => {
    if (items.length === 0 || busy) return;
    setBusy(true);
    let okCount = 0;

    for (const item of items) {
      const cfg = batchMode === 'custom' ? item.settings : shared;
      const startSec = cfg.trimStart.trim() ? Number(cfg.trimStart) : null;
      const endSec = cfg.trimEnd.trim() ? Number(cfg.trimEnd) : null;
      if (startSec !== null && endSec !== null && endSec <= startSec) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: 'error', error: 'Trim end must be greater than start.' } : it,
          ),
        );
        continue;
      }

      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, status: 'working', progress: 5, stage: 'Starting...', error: undefined } : it,
        ),
      );
      try {
        const res = await convertAudioFile(
          item.file,
          {
            engine,
            format: cfg.format,
            wavBitDepth: cfg.wavDepth,
            mp3Bitrate: cfg.mp3Bitrate,
            sampleRate: cfg.sampleRate === 'keep' ? 'keep' : Number(cfg.sampleRate),
            channels: cfg.channels,
            normalize: cfg.normalize,
            trimStartSec: startSec,
            trimEndSec: endSec,
          },
          (pct, label) => {
            setItems((prev) =>
              prev.map((it) => (it.id === item.id ? { ...it, progress: pct, stage: label } : it)),
            );
          },
        );
        const url = URL.createObjectURL(res.blob);
        urlsRef.current.add(url);
        setItems((prev) =>
          prev.map((it) => {
            if (it.id !== item.id) return it;
            if (it.resultUrl) {
              URL.revokeObjectURL(it.resultUrl);
              urlsRef.current.delete(it.resultUrl);
            }
            return { ...it, status: 'done', progress: 100, stage: 'Done', result: res, resultUrl: url };
          }),
        );
        okCount += 1;
      } catch (e) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, status: 'error', error: e instanceof Error ? e.message : 'Conversion failed.' }
              : it,
          ),
        );
      }
    }

    setBusy(false);
    notify(`Converted ${okCount}/${items.length} file(s)`);
  };

  const downloadOne = (it: QueueAudio) => {
    if (!it.result || !it.resultUrl) return;
    const a = document.createElement('a');
    a.href = it.resultUrl;
    a.download = it.result.filename;
    a.click();
  };

  const doneItems = items.filter((i) => i.status === 'done' && i.result);

  const downloadZip = async () => {
    if (doneItems.length === 0) return;
    const zipBlob = await buildZipBlobFromBlobs(
      doneItems.map((i) => ({ name: i.result!.filename, blob: i.result!.blob })),
    );
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = batchMode === 'custom' ? 'converted-audio-batch.zip' : `converted-audio-${shared.format}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    notify(`Downloaded ${doneItems.length} file(s) as .zip`);
  };

  const showBitrate =
    shared.format === 'mp3' || shared.format === 'm4a' || shared.format === 'ogg' || shared.format === 'opus';

  return (
    <section className="space-y-4 text-xs">
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Conversion Engine</h2>
            <p className="text-[0.6875rem] text-muted-foreground">
              Files stay strictly in temporary browser memory and clear when you close this tab.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-[0.625rem] font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-3 h-3 shrink-0" /> No Watermarks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleEngineChange('fast')}
            className={`text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-50 ${
              engine === 'fast'
                ? 'border-foreground bg-accent'
                : 'border-border bg-background hover:border-foreground/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Zap className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> Fast Mode
              </span>
              <span className="font-mono text-[0.59375rem] px-1.5 py-px rounded-sm border border-border bg-card text-muted-foreground">
                0 MB
              </span>
            </div>
            <p className="text-[0.6875rem] text-muted-foreground mt-1 leading-relaxed">
              Instant WAV and MP3 conversion. Extra formats stay locked until Full Engine is selected.
            </p>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleEngineChange('full')}
            className={`text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-50 ${
              engine === 'full'
                ? 'border-foreground bg-accent'
                : 'border-border bg-background hover:border-foreground/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Cpu className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> Full Engine
              </span>
              <span className="font-mono text-[0.59375rem] px-1.5 py-px rounded-sm border border-border bg-card text-muted-foreground">
                ~30 MB once
              </span>
            </div>
            <p className="text-[0.6875rem] text-muted-foreground mt-1 leading-relaxed">
              WAV, MP3, M4A, FLAC, OGG, OPUS, plus audio extraction from MP4, MKV, and MOV.
            </p>
          </button>
        </div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        className={`rounded-xl border border-dashed p-6 sm:p-7 text-center space-y-2 cursor-pointer transition-colors ${
          dragging ? 'border-foreground bg-accent/60' : 'border-border bg-card hover:border-foreground/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm,.mp4,.mkv,.mov"
          className="hidden"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <div className="w-10 h-10 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center mx-auto">
          {items.length > 0 ? <AudioLines className="w-5 h-5 shrink-0 text-foreground" /> : <Upload className="w-5 h-5 shrink-0 text-muted-foreground" />}
        </div>
        <div className="text-sm font-semibold text-foreground">Drop audio or video files here</div>
        <div className="text-[0.6875rem] text-muted-foreground">
          MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, WebM{engine === 'full' ? ', MP4, MKV, MOV' : ''}. Zero uploads.
        </div>
      </div>

      {hasVideoFile && engine === 'fast' && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-amber-700 dark:text-amber-300">
          <span>Video file detected. Switch to <strong>Full Engine</strong> for reliable MP4/MKV/MOV audio extraction.</span>
          <button
            type="button"
            onClick={() => handleEngineChange('full')}
            className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-semibold cursor-pointer shrink-0"
          >
            Use Full Engine
          </button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-foreground">Output Settings</span>
          <div className="inline-flex rounded-md border border-border bg-background p-0.5 gap-0.5">
            {([['same', 'Same for all'], ['custom', 'Custom per file']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={busy}
                onClick={() => handleBatchModeChange(id)}
                className={`h-7 px-2.5 rounded-sm text-[0.6875rem] cursor-pointer transition-colors disabled:opacity-40 ${
                  batchMode === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {batchMode === 'same' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Output Format</span>
                <Select ariaLabel="Output format" value={shared.format} onValueChange={(v) => patchShared({ format: v as AudioOutputFormat })} options={formatOptions} className="w-full h-9" />
              </label>

              {shared.format === 'wav' ? (
                <label className="block space-y-1">
                  <span className="text-[0.6875rem] font-medium text-muted-foreground">Bit Depth</span>
                  <Select ariaLabel="WAV bit depth" value={String(shared.wavDepth)} onValueChange={(v) => patchShared({ wavDepth: Number(v) as WavBitDepth })} options={WAV_DEPTH_OPTIONS} className="w-full h-9" />
                </label>
              ) : showBitrate ? (
                <label className="block space-y-1">
                  <span className="text-[0.6875rem] font-medium text-muted-foreground">Audio Quality (Bitrate)</span>
                  <Select ariaLabel="Audio bitrate" value={String(shared.mp3Bitrate)} onValueChange={(v) => patchShared({ mp3Bitrate: Number(v) as Mp3Bitrate })} options={BITRATE_OPTIONS} className="w-full h-9" />
                </label>
              ) : (
                <div className="space-y-1">
                  <span className="block text-[0.6875rem] font-medium text-muted-foreground">Compression</span>
                  <div className="h-9 px-2.5 rounded-md border border-border bg-secondary/50 flex items-center text-muted-foreground text-[0.6875rem]">
                    Lossless FLAC (level 5)
                  </div>
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Sample Rate</span>
                <Select ariaLabel="Sample rate" value={shared.sampleRate} onValueChange={(v) => patchShared({ sampleRate: v })} options={SAMPLE_RATE_OPTIONS} className="w-full h-9" />
              </label>

              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Channels</span>
                <Select ariaLabel="Channels" value={shared.channels} onValueChange={(v) => patchShared({ channels: v as ChannelMode })} options={CHANNEL_OPTIONS} className="w-full h-9" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim Start (seconds, optional)</span>
                <input value={shared.trimStart} onChange={(e) => patchShared({ trimStart: e.target.value.replace(/[^\d.]/g, '') })} placeholder="0" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground" />
              </label>
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim End (seconds, optional)</span>
                <input value={shared.trimEnd} onChange={(e) => patchShared({ trimEnd: e.target.value.replace(/[^\d.]/g, '') })} placeholder="Leave empty for full clip" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground" />
              </label>
              <div className="h-9 px-3 rounded-md border border-border bg-background flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] text-foreground">Normalize loudness (-1 dB)</span>
                <Switch checked={shared.normalize} onCheckedChange={(v) => patchShared({ normalize: v })} ariaLabel="Normalize loudness" />
              </div>
            </div>
          </>
        ) : (
          <p className="text-[0.6875rem] text-muted-foreground">
            Adjust format, quality, trim, and loudness directly inside each file row below.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button type="button" disabled={busy} onClick={clearAll} className="h-8 px-2.5 rounded-md border border-border bg-background hover:bg-accent text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
                <Trash2 className="w-3.5 h-3.5 shrink-0" /> Clear ({items.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {doneItems.length > 1 && (
              <button type="button" onClick={() => void downloadZip()} className="h-9 px-3.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.985] transition-transform">
                <Archive className="w-3.5 h-3.5 shrink-0 text-muted-foreground" /> Download All (.zip)
              </button>
            )}
            <button
              type="button"
              disabled={items.length === 0 || busy}
              onClick={() => void handleConvertAll()}
              className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 active:scale-[0.985] transition-transform"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
              {busy
                ? 'Converting...'
                : batchMode === 'custom'
                  ? `Convert All (${items.length})`
                  : `Convert ${items.length > 1 ? `All (${items.length})` : ''} to ${shared.format.toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((it) => (
            <AudioQueueRow
              key={it.id}
              item={it}
              busy={busy}
              customMode={batchMode === 'custom'}
              formatOptions={formatOptions}
              onPatchSettings={(patch) => patchItemSettings(it.id, patch)}
              onDownload={() => downloadOne(it)}
              onRemove={() => removeItem(it.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
