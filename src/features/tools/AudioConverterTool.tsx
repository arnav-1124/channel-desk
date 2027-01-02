import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  AudioLines,
  CheckCircle2,
  Cpu,
  Download,
  Loader2,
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
  formatBytes,
  formatDuration,
  isFormatSupportedByEngine,
  type AudioConvertResult,
  type AudioEngineMode,
  type AudioOutputFormat,
  type ChannelMode,
  type Mp3Bitrate,
  type WavBitDepth,
} from '@/lib/audioConverter';
import { buildZipBlobFromBlobs } from '@/lib/zipBuilder';

const WAV_DEPTH_OPTIONS: SelectOption[] = [
  { value: '16', label: '16-bit PCM (Standard)' },
  { value: '24', label: '24-bit PCM (Studio quality)' },
];

const BITRATE_OPTIONS: SelectOption[] = [
  { value: '128', label: '128 kbps (Small voice)' },
  { value: '192', label: '192 kbps (Balanced)' },
  { value: '256', label: '256 kbps (High quality)' },
  { value: '320', label: '320 kbps (Max quality)' },
];

const SAMPLE_RATE_OPTIONS: SelectOption[] = [
  { value: 'keep', label: 'Keep original' },
  { value: '48000', label: '48,000 Hz (YouTube / Video)' },
  { value: '44100', label: '44,100 Hz (Music / CD)' },
  { value: '22050', label: '22,050 Hz (Small voice)' },
];

const CHANNEL_OPTIONS: SelectOption[] = [
  { value: 'keep', label: 'Keep original' },
  { value: 'stereo', label: 'Stereo (2 channels)' },
  { value: 'mono', label: 'Mono (1 channel — smaller)' },
];

interface QueueAudio {
  id: string;
  file: File;
  status: 'pending' | 'working' | 'done' | 'error';
  progress: number;
  stage: string;
  result?: AudioConvertResult;
  resultUrl?: string;
  error?: string;
}

export function AudioConverterTool() {
  const { notify } = useWorkspace();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<QueueAudio[]>([]);
  const [engine, setEngine] = useState<AudioEngineMode>('fast');
  const [format, setFormat] = useState<AudioOutputFormat>('wav');
  const [wavDepth, setWavDepth] = useState<WavBitDepth>(16);
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>(192);
  const [sampleRate, setSampleRate] = useState<string>('keep');
  const [channels, setChannels] = useState<ChannelMode>('keep');
  const [normalize, setNormalize] = useState(false);
  const [trimStart, setTrimStart] = useState('');
  const [trimEnd, setTrimEnd] = useState('');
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

  const handleEngineChange = (next: AudioEngineMode) => {
    setEngine(next);
    if (next === 'fast' && !isFormatSupportedByEngine(format, 'fast')) {
      setFormat('wav');
    }
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming: QueueAudio[] = [];
    for (const file of Array.from(fileList)) {
      incoming.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        status: 'pending',
        progress: 0,
        stage: 'Ready',
      });
    }
    if (incoming.length === 0) return;
    if (items.length === 0 && incoming.length === 1) {
      if (/\.wav$/i.test(incoming[0].file.name)) setFormat('mp3');
      else if (/\.mp3$/i.test(incoming[0].file.name)) setFormat('wav');
    }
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
    const startSec = trimStart.trim() ? Number(trimStart) : null;
    const endSec = trimEnd.trim() ? Number(trimEnd) : null;
    if (startSec !== null && endSec !== null && endSec <= startSec) {
      notify('Trim end time must be greater than start time.');
      return;
    }

    setBusy(true);
    let okCount = 0;

    for (const item of items) {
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
            format,
            wavBitDepth: wavDepth,
            mp3Bitrate,
            sampleRate: sampleRate === 'keep' ? 'keep' : Number(sampleRate),
            channels,
            normalize,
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
    notify(`Converted ${okCount}/${items.length} file(s) cleanly`);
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
    a.download = `converted-audio-${format}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    notify(`Downloaded ${doneItems.length} file(s) as .zip`);
  };

  const showBitrate = format === 'mp3' || format === 'm4a' || format === 'ogg' || format === 'opus';

  return (
    <section className="space-y-4 text-xs">
      {/* Engine Selector */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Conversion Engine</h2>
            <p className="text-[0.6875rem] text-muted-foreground">
              Stored nowhere — files live strictly in temporary memory until you refresh or close this tab.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-[0.625rem] font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-3 h-3 shrink-0" /> Zero Watermarks · Zero Traces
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
                <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Fast Mode (Light)
              </span>
              <span className="font-mono text-[0.59375rem] px-1.5 py-px rounded-sm border border-border bg-card text-muted-foreground">
                0 MB · Instant
              </span>
            </div>
            <p className="text-[0.6875rem] text-muted-foreground mt-1 leading-relaxed">
              Instant conversion for <strong>WAV</strong> and <strong>MP3</strong>. Extra formats stay greyed out.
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
                <Cpu className="w-3.5 h-3.5 text-sky-500 shrink-0" /> Full Engine (All Formats)
              </span>
              <span className="font-mono text-[0.59375rem] px-1.5 py-px rounded-sm border border-border bg-card text-muted-foreground">
                ~30 MB 1× load
              </span>
            </div>
            <p className="text-[0.6875rem] text-muted-foreground mt-1 leading-relaxed">
              Unlocks <strong>WAV, MP3, M4A, FLAC, OGG, OPUS</strong> &amp; extracts audio from <strong>MP4 / MKV / MOV</strong>.
            </p>
          </button>
        </div>
      </div>

      {/* Multi-File Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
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
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-10 h-10 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center mx-auto">
          {items.length > 0 ? (
            <AudioLines className="w-5 h-5 shrink-0 text-emerald-500" />
          ) : (
            <Upload className="w-5 h-5 shrink-0 text-sky-500" />
          )}
        </div>
        <div className="text-sm font-semibold text-foreground">
          Drop one or multiple audio / video files here
        </div>
        <div className="text-[0.6875rem] text-muted-foreground">
          Batch convert MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, WebM{engine === 'full' ? ', MP4, MKV & MOV' : ''} — zero uploads.
        </div>
      </div>

      {hasVideoFile && engine === 'fast' && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-amber-700 dark:text-amber-300">
          <span>Video file in queue — switch to <strong>Full Engine</strong> for reliable MP4/MKV/MOV audio extraction.</span>
          <button
            type="button"
            onClick={() => handleEngineChange('full')}
            className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-semibold cursor-pointer shrink-0"
          >
            Switch to Full Engine
          </button>
        </div>
      )}

      {/* Options */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Output Format</span>
            <Select ariaLabel="Output format" value={format} onValueChange={(v) => setFormat(v as AudioOutputFormat)} options={formatOptions} className="w-full h-9" />
          </label>

          {format === 'wav' ? (
            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-medium text-muted-foreground">Bit Depth</span>
              <Select ariaLabel="WAV bit depth" value={String(wavDepth)} onValueChange={(v) => setWavDepth(Number(v) as WavBitDepth)} options={WAV_DEPTH_OPTIONS} className="w-full h-9" />
            </label>
          ) : showBitrate ? (
            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-medium text-muted-foreground">Audio Quality (Bitrate)</span>
              <Select ariaLabel="Audio bitrate" value={String(mp3Bitrate)} onValueChange={(v) => setMp3Bitrate(Number(v) as Mp3Bitrate)} options={BITRATE_OPTIONS} className="w-full h-9" />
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
            <Select ariaLabel="Sample rate" value={sampleRate} onValueChange={setSampleRate} options={SAMPLE_RATE_OPTIONS} className="w-full h-9" />
          </label>

          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Channels</span>
            <Select ariaLabel="Channels" value={channels} onValueChange={(v) => setChannels(v as ChannelMode)} options={CHANNEL_OPTIONS} className="w-full h-9" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim Start (seconds, optional)</span>
            <input value={trimStart} onChange={(e) => setTrimStart(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim End (seconds, optional)</span>
            <input value={trimEnd} onChange={(e) => setTrimEnd(e.target.value.replace(/[^\d.]/g, ''))} placeholder="Leave empty for full clip" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground" />
          </label>
          <div className="h-9 px-3 rounded-md border border-border bg-background flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] text-foreground">Normalize loudness (-1 dB)</span>
            <Switch checked={normalize} onCheckedChange={setNormalize} ariaLabel="Normalize loudness" />
          </div>
        </div>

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
              <button type="button" onClick={() => void downloadZip()} className="h-9 px-3.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Archive className="w-3.5 h-3.5 shrink-0 text-amber-500" /> Download All (.zip)
              </button>
            )}
            <button
              type="button"
              disabled={items.length === 0 || busy}
              onClick={() => void handleConvertAll()}
              className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
              {busy ? 'Converting...' : `Convert ${items.length > 1 ? `All (${items.length})` : ''} to ${format.toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>

      {/* Batch Queue */}
      {items.length > 0 && (
        <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((it) => {
            const diffPct =
              it.result && it.file.size > 0
                ? Math.round(((it.result.outputSize - it.file.size) / it.file.size) * 100)
                : null;
            return (
              <div key={it.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-foreground truncate">{it.result?.filename ?? it.file.name}</div>
                    <div className="text-[0.65625rem] font-mono text-muted-foreground">
                      {formatBytes(it.file.size)}
                      {it.result && (
                        <>
                          {' → '}
                          <strong className="text-foreground">{formatBytes(it.result.outputSize)}</strong>
                          {diffPct !== null && ` (${diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`})`}
                          {it.result.durationSeconds > 0 && ` · ${formatDuration(it.result.durationSeconds)}`}
                          {it.result.sampleRate > 0 && ` · ${it.result.sampleRate.toLocaleString()} Hz`}
                          {it.result.channels === 1 ? ' · Mono' : it.result.channels === 2 ? ' · Stereo' : ''}
                        </>
                      )}
                      {it.status === 'pending' && ' · Ready'}
                      {it.error && <span className="text-destructive ml-1">{it.error}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {it.status === 'working' && (
                      <span className="inline-flex items-center gap-1.5 text-[0.65625rem] font-mono text-sky-500">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> {it.progress}%
                      </span>
                    )}
                    {it.status === 'done' && (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <button type="button" onClick={() => downloadOne(it)} className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1 cursor-pointer">
                          <Download className="w-3 h-3 shrink-0" /> Save
                        </button>
                      </>
                    )}
                    <button type="button" disabled={busy} onClick={() => removeItem(it.id)} aria-label={`Remove ${it.file.name}`} className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-accent flex items-center justify-center cursor-pointer disabled:opacity-40">
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                {it.status === 'working' && (
                  <div className="space-y-1">
                    <div className="text-[0.65625rem] text-muted-foreground">{it.stage}</div>
                    <div className="h-1 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full bg-sky-500 transition-all" style={{ width: `${it.progress}%` }} />
                    </div>
                  </div>
                )}

                {it.resultUrl && <audio controls src={it.resultUrl} className="w-full h-9" />}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
