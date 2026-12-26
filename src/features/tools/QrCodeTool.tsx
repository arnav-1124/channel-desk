import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { useWorkspace } from '@/app/WorkspaceContext';

export function QrCodeTool() {
  const { notify } = useWorkspace();
  const [url, setUrl] = useState('https://www.youtube.com/@YouTube');
  const [size, setSize] = useState(512);
  const [margin, setMargin] = useState(2);
  const [dark, setDark] = useState('#111827');
  const [light, setLight] = useState('#ffffff');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = url.trim();
    if (!trimmed) {
      setDataUrl(null);
      setSvgMarkup(null);
      setError(null);
      return;
    }
    let active = true;
    const opts = { width: size, margin, color: { dark, light }, errorCorrectionLevel: 'M' as const };
    Promise.all([QRCode.toDataURL(trimmed, opts), QRCode.toString(trimmed, { ...opts, type: 'svg' })])
      .then(([png, svg]) => {
        if (!active) return;
        setDataUrl(png);
        setSvgMarkup(svg);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Could not generate QR code for that text.');
      });
    return () => { active = false; };
  }, [url, size, margin, dark, light]);

  const downloadFile = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    a.click();
    notify(`Downloaded ${filename}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-cyan-500 shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">YouTube Link or Text</h2>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Channel URL, Video Link, Short Link, or Subscribe Link</span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/@channelname or https://youtu.be/..."
            className="w-full h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Export Size</span>
              <span className="font-mono text-foreground">{size} × {size} px</span>
            </div>
            <Slider ariaLabel="QR export size" min={256} max={1024} step={64} value={size} onChange={setSize} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Quiet Border</span>
              <span className="font-mono text-foreground">{margin}</span>
            </div>
            <Slider ariaLabel="QR border margin" min={0} max={6} step={1} value={margin} onChange={setMargin} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-[0.6875rem] text-muted-foreground">QR Color</span>
            <div className="flex items-center gap-2 rounded-md border border-input bg-background px-2 h-9">
              <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="w-6 h-6 shrink-0 bg-transparent border-0 cursor-pointer" />
              <span className="font-mono text-[0.6875rem] text-foreground">{dark}</span>
            </div>
          </label>
          <label className="space-y-1 block">
            <span className="text-[0.6875rem] text-muted-foreground">Background</span>
            <div className="flex items-center gap-2 rounded-md border border-input bg-background px-2 h-9">
              <input type="color" value={light} onChange={(e) => setLight(e.target.value)} className="w-6 h-6 shrink-0 bg-transparent border-0 cursor-pointer" />
              <span className="font-mono text-[0.6875rem] text-foreground">{light}</span>
            </div>
          </label>
        </div>

        {error && <p className="text-destructive">{error}</p>}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col items-center justify-center gap-4">
        <div className="w-56 h-56 rounded-lg border border-border bg-background flex items-center justify-center p-2 overflow-hidden">
          {dataUrl ? (
            <img src={dataUrl} alt="Generated YouTube QR code" className="w-full h-full object-contain" />
          ) : (
            <span className="text-muted-foreground text-center px-4">Paste a YouTube link to preview your QR code.</span>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={() => dataUrl && downloadFile(dataUrl, 'youtube-qr.png')}
            className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> Download PNG
          </button>
          <button
            type="button"
            disabled={!svgMarkup}
            onClick={() => {
              if (!svgMarkup) return;
              const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
              const objUrl = URL.createObjectURL(blob);
              downloadFile(objUrl, 'youtube-qr.svg');
              window.setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
            }}
            className="h-9 px-3.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-sky-500" /> Download SVG
          </button>
        </div>
      </section>
    </div>
  );
}
