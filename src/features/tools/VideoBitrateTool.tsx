import { useState } from 'react';
import { HardDriveUpload } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';

const PRESETS = [
  { id: '1080p30', label: '1080p 30fps', videoMbps: 8, audioMbps: 0.384 },
  { id: '1080p60', label: '1080p 60fps', videoMbps: 12, audioMbps: 0.384 },
  { id: '1440p30', label: '1440p 30fps', videoMbps: 16, audioMbps: 0.384 },
  { id: '1440p60', label: '1440p 60fps', videoMbps: 24, audioMbps: 0.384 },
  { id: '4k30', label: '4K 30fps', videoMbps: 40, audioMbps: 0.384 },
  { id: '4k60', label: '4K 60fps', videoMbps: 58, audioMbps: 0.384 },
];

function fmtDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function VideoBitrateTool() {
  const [presetId, setPresetId] = useState('1080p60');
  const [minutes, setMinutes] = useState(12);
  const [videoMbps, setVideoMbps] = useState(12);
  const [audioKbps, setAudioKbps] = useState(384);
  const [uploadMbps, setUploadMbps] = useState(25);

  const totalSec = Math.max(0, minutes) * 60;
  const totalMbps = Math.max(0, videoMbps) + Math.max(0, audioKbps) / 1000;
  const sizeMB = (totalMbps * totalSec) / 8;
  const sizeGB = sizeMB / 1024;
  const uploadSec = uploadMbps > 0 ? (sizeMB * 8) / uploadMbps : 0;

  return (
    <div className="max-w-3xl space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
          <HardDriveUpload className="w-4 h-4 text-amber-500 shrink-0" />
          <span>YouTube Recommended Bitrate Presets</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPresetId(p.id);
                setVideoMbps(p.videoMbps);
                setAudioKbps(Math.round(p.audioMbps * 1000));
              }}
              className={`h-8 px-3 rounded-md border cursor-pointer transition-colors ${
                presetId === p.id
                  ? 'bg-primary text-primary-foreground border-primary font-medium'
                  : 'bg-background border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Video Length</span>
              <span className="font-mono text-foreground">{minutes} min</span>
            </div>
            <Slider ariaLabel="Video duration minutes" min={1} max={120} step={1} value={minutes} onChange={setMinutes} />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Upload Internet Speed</span>
              <span className="font-mono text-foreground">{uploadMbps} Mbps</span>
            </div>
            <Slider ariaLabel="Upload speed Mbps" min={1} max={250} step={1} value={uploadMbps} onChange={setUploadMbps} />
          </div>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Video Bitrate (Mbps)</span>
            <input
              type="text"
              inputMode="decimal"
              value={String(videoMbps)}
              onChange={(e) => setVideoMbps(Number(e.target.value.replace(/[^\d.]/g, '')) || 0)}
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Audio Bitrate (kbps)</span>
            <input
              type="text"
              inputMode="numeric"
              value={String(audioKbps)}
              onChange={(e) => setAudioKbps(Number(e.target.value.replace(/[^\d]/g, '')) || 0)}
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <StatCard label="Estimated File Size" value={sizeGB >= 1 ? `${sizeGB.toFixed(2)} GB` : `${Math.round(sizeMB)} MB`} />
          <StatCard label="Estimated Upload Time" value={fmtDuration(uploadSec)} />
          <StatCard label="Combined Bitrate" value={`${totalMbps.toFixed(2)} Mbps`} />
        </div>

        <p className="font-mono text-[0.65625rem] text-muted-foreground border-t border-border pt-2">
          Formula: ({videoMbps} + {(audioKbps / 1000).toFixed(3)}) Mbps × {totalSec}s ÷ 8 = {Math.round(sizeMB)} MB
        </p>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3.5 py-2.5">
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold font-mono text-foreground mt-0.5 tabular-nums">{value}</div>
    </div>
  );
}
