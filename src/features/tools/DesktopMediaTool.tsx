import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import {
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Film,
  Loader2,
  Music2,
  RefreshCw,
  Scissors,
  Subtitles,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { DesktopBadge, useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { formatLookupError } from '@/lib/ytLookupClient';

interface ToolBinaryStatus {
  installed: boolean;
  version: string | null;
  path: string | null;
}

interface MediaToolsStatus {
  ffmpeg: ToolBinaryStatus;
  ytdlp: ToolBinaryStatus;
}

type MediaTab = 'frame' | 'audio' | 'gif' | 'clip' | 'subs';

const TABS: Array<{ id: MediaTab; label: string; icon: typeof Camera }> = [
  { id: 'frame', label: 'Frame Grabber', icon: Camera },
  { id: 'audio', label: 'Video → Audio', icon: Music2 },
  { id: 'gif', label: 'Video → GIF', icon: Film },
  { id: 'clip', label: 'Clipper', icon: Scissors },
  { id: 'subs', label: 'Subtitles (.srt)', icon: Subtitles },
];

export function DesktopMediaTool() {
  const { notify } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const isDesktop = isTauriRuntime();
  const [status, setStatus] = useState<MediaToolsStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState<MediaTab>('frame');
  const [inputPath, setInputPath] = useState('');
  const [startSec, setStartSec] = useState('5');
  const [durationSec, setDurationSec] = useState('4');
  const [gifWidth, setGifWidth] = useState('640');
  const [audioFmt, setAudioFmt] = useState<'mp3' | 'wav'>('mp3');
  const [subUrl, setSubUrl] = useState('');
  const [subLang, setSubLang] = useState('en');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const probe = async () => {
    if (!isDesktop) return;
    setChecking(true);
    try {
      setStatus(await invoke<MediaToolsStatus>('check_media_tools'));
    } catch (e) {
      setError(formatLookupError(e));
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void probe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isDesktop) {
    return (
      <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground inline-flex items-center gap-2">
              Local Media Toolkit <DesktopBadge />
            </h2>
            <p className="text-muted-foreground leading-relaxed max-w-2xl">
              Runs <strong>ffmpeg</strong> and <strong>yt-dlp</strong> directly on your own computer with zero file-size limits, zero ads, and your videos never leave your PC.
            </p>
          </div>
          <a
            href="https://github.com/arnav-1124/channel-desk/releases/latest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium items-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" /> Download Desktop App
          </a>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                openDesktopOnly(
                  label,
                  'The Local Media Toolkit runs ffmpeg and yt-dlp locally on your PC so videos never get uploaded to a server. Install the free Windows Desktop App (3.3 MB) to unlock it.',
                )
              }
              className="h-9 px-3 rounded-md border border-border bg-secondary/50 text-muted-foreground inline-flex items-center gap-1.5 opacity-60 hover:opacity-85 transition-opacity cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
              <DesktopBadge />
            </button>
          ))}
        </div>
      </section>
    );
  }

  const pickVideo = async () => {
    const picked = await open({
      multiple: false,
      filters: [{ name: 'Video', extensions: ['mp4', 'mkv', 'mov', 'webm', 'avi'] }],
    });
    if (typeof picked === 'string') {
      setInputPath(picked);
      setError(null);
    }
  };

  const runAction = async () => {
    setError(null);
    setResultMsg(null);
    setBusy(true);
    try {
      if (tab === 'subs') {
        const dir = await open({ directory: true, multiple: false });
        if (typeof dir !== 'string') return;
        const savedDir = await invoke<string>('download_subtitles', { videoUrl: subUrl, lang: subLang, outputDir: dir });
        setResultMsg(`Saved subtitles inside: ${savedDir}`);
        notify('Downloaded subtitles');
        return;
      }
      if (!inputPath) {
        setError('Pick a local video file first.');
        return;
      }
      if (tab === 'frame') {
        const out = await save({ defaultPath: 'frame.png', filters: [{ name: 'PNG Image', extensions: ['png', 'jpg'] }] });
        if (!out) return;
        const saved = await invoke<string>('extract_video_frame', { inputPath, timestampSec: Number(startSec) || 0, outputPath: out });
        setResultMsg(`Saved frame: ${saved}`);
      } else if (tab === 'audio') {
        const out = await save({ defaultPath: `audio.${audioFmt}`, filters: [{ name: audioFmt.toUpperCase(), extensions: [audioFmt] }] });
        if (!out) return;
        const saved = await invoke<string>('convert_video_to_audio', { inputPath, format: audioFmt, outputPath: out });
        setResultMsg(`Saved audio: ${saved}`);
      } else if (tab === 'gif') {
        const out = await save({ defaultPath: 'clip.gif', filters: [{ name: 'GIF Image', extensions: ['gif'] }] });
        if (!out) return;
        const saved = await invoke<string>('convert_video_to_gif', {
          inputPath,
          startSec: Number(startSec) || 0,
          durationSec: Number(durationSec) || 4,
          width: Number(gifWidth) || 640,
          outputPath: out,
        });
        setResultMsg(`Saved GIF: ${saved}`);
      } else if (tab === 'clip') {
        const out = await save({ defaultPath: 'clip.mp4', filters: [{ name: 'Video', extensions: ['mp4', 'mkv', 'mov'] }] });
        if (!out) return;
        const saved = await invoke<string>('clip_video', {
          inputPath,
          startSec: Number(startSec) || 0,
          durationSec: Number(durationSec) || 10,
          outputPath: out,
        });
        setResultMsg(`Saved clip: ${saved}`);
      }
      notify('Media task complete');
    } catch (e) {
      setError(formatLookupError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <BinaryBadge name="ffmpeg" status={status?.ffmpeg} installCmd="winget install Gyan.FFmpeg" onCopy={notify} />
          <BinaryBadge name="yt-dlp" status={status?.ytdlp} installCmd="winget install yt-dlp.yt-dlp" onCopy={notify} />
        </div>
        <button type="button" onClick={() => void probe()} disabled={checking} className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer">
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} /> Re-check
        </button>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setError(null); setResultMsg(null); }}
                className={`h-8 px-3 rounded-md border inline-flex items-center gap-1.5 cursor-pointer ${
                  tab === t.id ? 'bg-primary text-primary-foreground border-primary font-medium' : 'bg-background border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'subs' ? (
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
            <label className="block space-y-1">
              <span className="text-[0.6875rem] text-muted-foreground">YouTube Video URL</span>
              <input value={subUrl} onChange={(e) => setSubUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
            </label>
            <label className="block space-y-1">
              <span className="text-[0.6875rem] text-muted-foreground">Language</span>
              <input value={subLang} onChange={(e) => setSubLang(e.target.value)} placeholder="en" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" onClick={() => void pickVideo()} className="h-9 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium cursor-pointer">
                Choose Local Video
              </button>
              <span className="font-mono text-[0.6875rem] text-muted-foreground truncate max-w-lg">{inputPath || 'No file selected'}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {tab !== 'audio' && (
                <label className="block space-y-1">
                  <span className="text-[0.6875rem] text-muted-foreground">{tab === 'frame' ? 'Timestamp (sec)' : 'Start (sec)'}</span>
                  <input value={startSec} onChange={(e) => setStartSec(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
                </label>
              )}
              {(tab === 'gif' || tab === 'clip') && (
                <label className="block space-y-1">
                  <span className="text-[0.6875rem] text-muted-foreground">Duration (sec)</span>
                  <input value={durationSec} onChange={(e) => setDurationSec(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
                </label>
              )}
              {tab === 'gif' && (
                <label className="block space-y-1">
                  <span className="text-[0.6875rem] text-muted-foreground">GIF Width (px)</span>
                  <input value={gifWidth} onChange={(e) => setGifWidth(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
                </label>
              )}
              {tab === 'audio' && (
                <div className="flex items-end gap-2">
                  {(['mp3', 'wav'] as const).map((fmt) => (
                    <button key={fmt} type="button" onClick={() => setAudioFmt(fmt)} className={`h-9 px-3 rounded-md border uppercase cursor-pointer ${audioFmt === fmt ? 'bg-primary text-primary-foreground border-primary font-medium' : 'bg-background border-border text-muted-foreground'}`}>
                      {fmt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={busy || (tab === 'subs' ? !status?.ytdlp.installed || !subUrl.trim() : !status?.ffmpeg.installed || !inputPath)}
          onClick={() => void runAction()}
          className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          Run {TABS.find((t) => t.id === tab)?.label}
        </button>

        {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}
        {resultMsg && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300 font-mono text-[0.6875rem] break-all">{resultMsg}</div>}
      </section>
    </div>
  );
}

function BinaryBadge({
  name,
  status,
  installCmd,
  onCopy,
}: {
  name: string;
  status?: ToolBinaryStatus;
  installCmd: string;
  onCopy: (m: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {status?.installed ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
      ) : (
        <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
      )}
      <span className="font-mono font-semibold text-foreground">{name}</span>
      {status?.installed ? (
        <span className="text-[0.6875rem] text-muted-foreground">Ready</span>
      ) : (
        <button
          type="button"
          onClick={() => void navigator.clipboard.writeText(installCmd).then(() => onCopy(`Copied: ${installCmd}`))}
          className="h-6 px-2 rounded-sm border border-border bg-secondary hover:bg-accent text-[0.65625rem] font-mono text-foreground inline-flex items-center gap-1 cursor-pointer"
        >
          <Copy className="w-3 h-3 text-sky-500" /> {installCmd}
        </button>
      )}
    </div>
  );
}
