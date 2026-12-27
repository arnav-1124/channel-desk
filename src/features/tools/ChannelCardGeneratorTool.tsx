import { useRef, useState } from 'react';
import { CheckCircle2, Download, Upload, UserCircle2 } from 'lucide-react';
import { Switch } from '@/components/ui/Switch';
import { useWorkspace } from '@/app/WorkspaceContext';

export function ChannelCardGeneratorTool() {
  const { notify } = useWorkspace();
  const [name, setName] = useState('ChannelDesk Studio');
  const [handle, setHandle] = useState('@channeldesk');
  const [subs, setSubs] = useState('128K subscribers');
  const [videos, setVideos] = useState('84 videos');
  const [bio, setBio] = useState('Practical YouTube workflow tips, analytics breakdowns, and honest creator tools.');
  const [verified, setVerified] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const avatarRef = useRef<HTMLInputElement | null>(null);
  const bannerRef = useRef<HTMLInputElement | null>(null);

  const loadImg = (file: File, setter: (v: string | null) => void) => {
    const reader = new FileReader();
    reader.onload = () => setter(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const exportPng = async () => {
    const width = 1040;
    const height = 430;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const card = styles.getPropertyValue('--card').trim() || '#18181b';
    const bg = styles.getPropertyValue('--secondary').trim() || '#27272a';
    const fg = styles.getPropertyValue('--foreground').trim() || '#fafafa';
    const muted = styles.getPropertyValue('--muted-foreground').trim() || '#a1a1aa';
    const border = styles.getPropertyValue('--border').trim() || '#3f3f46';

    ctx.fillStyle = card;
    ctx.fillRect(0, 0, width, height);

    if (bannerUrl) {
      const img = new Image();
      await new Promise<void>((res) => {
        img.onload = () => {
          const scale = Math.max(width / img.width, 190 / img.height);
          const sw = img.width * scale;
          const sh = img.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, width, 190);
          ctx.clip();
          ctx.drawImage(img, (width - sw) / 2, (190 - sh) / 2, sw, sh);
          ctx.restore();
          res();
        };
        img.onerror = () => res();
        img.src = bannerUrl;
      });
    } else {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, 190);
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(108, 295, 68, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (avatarUrl) {
      const img = new Image();
      await new Promise<void>((res) => {
        img.onload = () => { ctx.drawImage(img, 40, 227, 136, 136); res(); };
        img.onerror = () => res();
        img.src = avatarUrl;
      });
    } else {
      ctx.fillStyle = border;
      ctx.fillRect(40, 227, 136, 136);
      ctx.fillStyle = fg;
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name.trim()[0] ?? 'C').toUpperCase(), 108, 298);
    }
    ctx.restore();

    ctx.fillStyle = fg;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${name || 'Channel Name'}${verified ? ' ✓' : ''}`, 206, 266);

    ctx.fillStyle = muted;
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText(`${handle || '@handle'} • ${subs || '0 subscribers'} • ${videos || '0 videos'}`, 206, 302);

    ctx.fillStyle = muted;
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText((bio || '').slice(0, 92), 206, 336);

    ctx.fillStyle = fg;
    ctx.fillRect(206, 360, 148, 42);
    ctx.fillStyle = card;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Subscribe', 280, 386);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'youtube-channel-card.png';
    a.click();
    notify('Downloaded channel profile card PNG');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Channel Details</h2>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => avatarRef.current?.click()} className="h-8 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-sky-500" /> Avatar
            </button>
            <button type="button" onClick={() => bannerRef.current?.click()} className="h-8 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-violet-500" /> Banner
            </button>
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImg(f, setAvatarUrl); }} />
            <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImg(f, setBannerUrl); }} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Channel Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Handle</span>
            <input value={handle} onChange={(e) => setHandle(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Subscribers Label</span>
            <input value={subs} onChange={(e) => setSubs(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Videos Label</span>
            <input value={videos} onChange={(e) => setVideos(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Short Channel Bio</span>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
          <Switch checked={verified} onCheckedChange={setVerified} ariaLabel="Show verified checkmark" />
          <span>Verified checkmark badge</span>
        </label>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
        <div className="rounded-xl border border-border bg-background overflow-hidden">
          <div className="h-24 bg-secondary border-b border-border overflow-hidden flex items-center justify-center">
            {bannerUrl ? (
              <img src={bannerUrl} alt="Banner preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[0.6875rem] text-muted-foreground">Banner Area (optional)</span>
            )}
          </div>
          <div className="p-4 flex items-start gap-3.5">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar preview" className="w-16 h-16 rounded-full object-cover border border-border shrink-0" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-secondary border border-border flex items-center justify-center text-xl font-bold text-foreground shrink-0">
                {(name.trim()[0] ?? 'C').toUpperCase()}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold text-foreground truncate">{name || 'Channel Name'}</span>
                {verified && <CheckCircle2 className="w-4 h-4 text-muted-foreground shrink-0" />}
              </div>
              <div className="text-[0.6875rem] text-muted-foreground">{handle} · {subs} · {videos}</div>
              <p className="text-[0.71875rem] text-muted-foreground line-clamp-2">{bio}</p>
              <span className="inline-flex h-7 px-3.5 rounded-md bg-primary text-primary-foreground items-center font-medium mt-1">Subscribe</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <span className="text-[0.65625rem] text-muted-foreground">Mockup only for thumbnails, tutorials &amp; pitch decks.</span>
          <button type="button" onClick={() => void exportPng()} className="h-9 px-3.5 shrink-0 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export PNG
          </button>
        </div>
      </section>
    </div>
  );
}
