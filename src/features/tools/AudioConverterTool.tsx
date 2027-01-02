import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Cpu,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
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

export function AudioConverterTool() {
  const { notify } = useWorkspace();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AudioConvertResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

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
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }, [sourceUrl]);

  useEffect(() => () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
  }, [resultUrl]);

  const isVideoFile = Boolean(file && (file.type.startsWith('video/') || /\.(mp4|mkv|mov|avi|webm)$/i.test(file.name)));

  const formatOptions = useMemo<SelectOption[]>(
    () =>
      AUDIO_FORMATS.map((f) => {
        const disabled = engine === 'fast' && !f.fastSupported;
        return {
          value: f.id,
          label: f.label,
          disabled,
          hint: disabled ? 'Full Engine' : undefined,
        };
      }),
    [engine],
  );

  const handleEngineChange = (next: AudioEngineMode) => {
    setEngine(next);
    setError(null);
    if (next === 'fast' && !isFormatSupportedByEngine(format, 'fast')) {
      setFormat('wav');
    }
  };

  const handleSelectFile = (next: File | null) => {
    if (!next) return;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setFile(next);
    setSourceUrl(next.type.startsWith('audio/') ? URL.createObjectURL(next) : null);
    setResult(null);
    setResultUrl(null);
    setError(null);
    setProgress(0);
    setStage('');

    if (/\.wav$/i.test(next.name)) {
      setFormat('mp3');
    } else if (/\.mp3$/i.test(next.name)) {
      setFormat('wav');
    }
  };

  const handleConvert = async () => {
    if (!file || busy) return;
    setError(null);
    setBusy(true);
    setProgress(5);
    setStage('Starting...');
    try {
      const startSec = trimStart.trim() ? Number(trimStart) : null;
      const endSec = trimEnd.trim() ? Number(trimEnd) : null;
      if (startSec !== null && endSec !== null && endSec <= startSec) {
        throw new Error('Trim end time must be greater than start time.');
      }
      const res = await convertAudioFile(
        file,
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
          setProgress(pct);
          setStage(label);
        },
      );
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResult(res);
      setResultUrl(URL.createObjectURL(res.blob));
      notify(`Converted cleanly to ${res.filename}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed. Try switching to Full Engine or another file.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () => {
    if (!result || !resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = result.filename;
    a.click();
  };

  const sizeDiffPct =
    file && result && file.size > 0
      ? Math.round(((result.outputSize - file.size) / file.size) * 100)
      : null;

  const showBitrate = format === 'mp3' || format === 'm4a' || format === 'ogg' || format === 'opus';

  return (
    <section className="space-y-4 text-xs">
      {/* Engine Selector */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Conversion Engine</h2>
            <p className="text-[0.6875rem] text-muted-foreground">
              Choose speed vs extra output formats — your selection automatically unlocks or greys out formats below.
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
              Instant in-browser conversion for <strong>WAV</strong> and <strong>MP3</strong>. Extra formats stay greyed out.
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
              Unlocks <strong>WAV, MP3, M4A, FLAC, OGG, OPUS</strong> &amp; extracts audio from <strong>MP4 / MKV / MOV</strong>. Cached locally after first load.
            </p>
          </button>
        </div>
      </div>

      {/* Drop Zone / File Picker */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleSelectFile(e.dataTransfer.files?.[0] ?? null);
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
          accept="audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm,.mp4,.mkv,.mov"
          className="hidden"
          onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
        />
        <div className="w-10 h-10 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center mx-auto">
          {file ? (
            <AudioLines className="w-5 h-5 shrink-0 text-emerald-500" />
          ) : (
            <Upload className="w-5 h-5 shrink-0 text-sky-500" />
          )}
        </div>
        {file ? (
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-foreground break-all">{file.name}</div>
            <div className="text-[0.6875rem] text-muted-foreground font-mono">
              {formatBytes(file.size)} · Click or drop another file to replace
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-foreground">Drop an audio or video file here</div>
            <div className="text-[0.6875rem] text-muted-foreground">
              MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, WebM{engine === 'full' ? ', MP4, MKV & MOV' : ''} — zero uploads, runs strictly on your device.
            </div>
          </div>
        )}
      </div>

      {/* Helpful video-to-audio switch hint */}
      {isVideoFile && engine === 'fast' && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-amber-700 dark:text-amber-300">
          <span>Video file detected — switch to <strong>Full Engine</strong> for reliable audio extraction from MP4/MKV/MOV.</span>
          <button
            type="button"
            onClick={() => handleEngineChange('full')}
            className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-semibold cursor-pointer shrink-0"
          >
            Switch to Full Engine
          </button>
        </div>
      )}

      {/* Original Preview */}
      {file && sourceUrl && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">Original Audio</span>
            <span className="font-mono text-[0.65625rem] text-muted-foreground">{formatBytes(file.size)}</span>
          </div>
          <audio controls src={sourceUrl} className="w-full h-9" />
        </div>
      )}

      {/* Conversion Options */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Output Format</span>
            <Select
              ariaLabel="Output format"
              value={format}
              onValueChange={(v) => setFormat(v as AudioOutputFormat)}
              options={formatOptions}
              className="w-full h-9"
            />
          </label>

          {format === 'wav' ? (
            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-medium text-muted-foreground">Bit Depth</span>
              <Select
                ariaLabel="WAV bit depth"
                value={String(wavDepth)}
                onValueChange={(v) => setWavDepth(Number(v) as WavBitDepth)}
                options={WAV_DEPTH_OPTIONS}
                className="w-full h-9"
              />
            </label>
          ) : showBitrate ? (
            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-medium text-muted-foreground">Audio Quality (Bitrate)</span>
              <Select
                ariaLabel="Audio bitrate"
                value={String(mp3Bitrate)}
                onValueChange={(v) => setMp3Bitrate(Number(v) as Mp3Bitrate)}
                options={BITRATE_OPTIONS}
                className="w-full h-9"
              />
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
            <Select
              ariaLabel="Sample rate"
              value={sampleRate}
              onValueChange={setSampleRate}
              options={SAMPLE_RATE_OPTIONS}
              className="w-full h-9"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Channels</span>
            <Select
              ariaLabel="Channels"
              value={channels}
              onValueChange={(v) => setChannels(v as ChannelMode)}
              options={CHANNEL_OPTIONS}
              className="w-full h-9"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim Start (seconds, optional)</span>
            <input
              value={trimStart}
              onChange={(e) => setTrimStart(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="0"
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Trim End (seconds, optional)</span>
            <input
              value={trimEnd}
              onChange={(e) => setTrimEnd(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="Leave empty for full clip"
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground"
            />
          </label>
          <div className="h-9 px-3 rounded-md border border-border bg-background flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] text-foreground">Normalize loudness (-1 dB)</span>
            <Switch checked={normalize} onCheckedChange={setNormalize} ariaLabel="Normalize loudness" />
          </div>
        </div>

        {busy && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" /> {stage}
              </span>
              <span className="font-mono text-muted-foreground">{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full bg-sky-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[0.6875rem] text-muted-foreground">
            Clean export: strips old metadata &amp; adds zero watermarks, zero tags, zero traces.
          </span>
          <button
            type="button"
            disabled={!file || busy}
            onClick={() => void handleConvert()}
            className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Converting...' : `Convert to ${format.toUpperCase()}`}
          </button>
        </div>
      </div>

      {/* Converted Output */}
      {result && resultUrl && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{result.filename}</span>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" /> Download {format.toUpperCase()}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[0.6875rem]">
            <div className="rounded-md border border-border bg-card px-2.5 py-2">
              <div className="text-muted-foreground">File Size</div>
              <div className="font-mono font-semibold text-foreground">
                {formatBytes(result.outputSize)}{' '}
                {sizeDiffPct !== null && (
                  <span className="text-[0.625rem] text-muted-foreground">
                    ({sizeDiffPct > 0 ? `+${sizeDiffPct}%` : `${sizeDiffPct}%`})
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-md border border-border bg-card px-2.5 py-2">
              <div className="text-muted-foreground">Duration</div>
              <div className="font-mono font-semibold text-foreground">
                {result.durationSeconds > 0 ? formatDuration(result.durationSeconds) : '—'}
              </div>
            </div>
            <div className="rounded-md border border-border bg-card px-2.5 py-2">
              <div className="text-muted-foreground">Sample Rate</div>
              <div className="font-mono font-semibold text-foreground">
                {result.sampleRate > 0 ? `${result.sampleRate.toLocaleString()} Hz` : 'Original'}
              </div>
            </div>
            <div className="rounded-md border border-border bg-card px-2.5 py-2">
              <div className="text-muted-foreground">Channels</div>
              <div className="font-mono font-semibold text-foreground">
                {result.channels === 1 ? 'Mono (1 ch)' : result.channels === 2 ? 'Stereo (2 ch)' : 'Original'}
              </div>
            </div>
          </div>

          <audio controls src={resultUrl} className="w-full h-9" />
        </div>
      )}
    </section>
  );
}
