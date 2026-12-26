import { useRef, useState } from 'react';
import { CheckCircle2, Download, Heart, MessageSquare, ThumbsUp, Upload } from 'lucide-react';
import { Switch } from '@/components/ui/Switch';
import { useWorkspace } from '@/app/WorkspaceContext';

export function CommentGeneratorTool() {
  const { notify } = useWorkspace();
  const [author, setAuthor] = useState('@CreatorFan');
  const [verified, setVerified] = useState(false);
  const [timeAgo, setTimeAgo] = useState('3 hours ago');
  const [text, setText] = useState('This breakdown finally made YouTube analytics click for me. Best tutorial I watched all week!');
  const [likes, setLikes] = useState('1.4K');
  const [replies, setReplies] = useState('24');
  const [hearted, setHearted] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pickAvatar = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const exportPng = async () => {
    const width = 920;
    const height = 260;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue('--card').trim() || '#18181b';
    const fg = styles.getPropertyValue('--foreground').trim() || '#fafafa';
    const muted = styles.getPropertyValue('--muted-foreground').trim() || '#a1a1aa';
    const border = styles.getPropertyValue('--border').trim() || '#27272a';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);

    ctx.save();
    ctx.beginPath();
    ctx.arc(64, 68, 30, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (avatarUrl) {
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => { ctx.drawImage(img, 34, 38, 60, 60); resolve(); };
        img.onerror = () => resolve();
        img.src = avatarUrl;
      });
    } else {
      ctx.fillStyle = border;
      ctx.fillRect(34, 38, 60, 60);
      ctx.fillStyle = fg;
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((author.replace(/^@/, '')[0] ?? 'U').toUpperCase(), 64, 69);
    }
    ctx.restore();

    ctx.fillStyle = fg;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${author || '@User'}${verified ? ' ✓' : ''}`, 114, 54);
    const nameW = ctx.measureText(`${author || '@User'}${verified ? ' ✓' : ''}`).width;
    ctx.fillStyle = muted;
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText(timeAgo || 'just now', 128 + nameW, 54);

    ctx.fillStyle = fg;
    ctx.font = '400 22px system-ui, sans-serif';
    const words = (text || '').split(/\s+/);
    let line = '';
    let y = 96;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > width - 150) {
        ctx.fillText(line, 114, y);
        line = w;
        y += 32;
        if (y > 180) break;
      } else {
        line = test;
      }
    }
    if (line && y <= 185) ctx.fillText(line, 114, y);

    ctx.fillStyle = muted;
    ctx.font = '500 19px system-ui, sans-serif';
    ctx.fillText(`👍 ${likes || '0'}${hearted ? '   ❤️' : ''}${replies ? `   ${replies} replies` : ''}`, 114, height - 36);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'youtube-comment-mockup.png';
    a.click();
    notify('Downloaded comment mockup PNG');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-sky-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Comment Details</h2>
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-500" /> Avatar
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAvatar(f); }} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Author Handle</span>
            <input value={author} onChange={(e) => setAuthor(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Time Ago</span>
            <input value={timeAgo} onChange={(e) => setTimeAgo(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Likes Count</span>
            <input value={likes} onChange={(e) => setLikes(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Replies Count</span>
            <input value={replies} onChange={(e) => setReplies(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Comment Text</span>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <div className="flex flex-wrap items-center gap-5 pt-1">
          <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
            <Switch checked={verified} onCheckedChange={setVerified} ariaLabel="Verified badge" />
            <span>Verified badge</span>
          </label>
          <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
            <Switch checked={hearted} onCheckedChange={setHearted} ariaLabel="Creator heart" />
            <span>Creator heart</span>
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Live Mockup Preview</h2>
          <div className="rounded-xl border border-border bg-background p-4 flex items-start gap-3">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Author avatar" className="w-10 h-10 rounded-full object-cover shrink-0 border border-border" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center font-semibold text-foreground shrink-0">
                {(author.replace(/^@/, '')[0] ?? 'U').toUpperCase()}
              </div>
            )}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-foreground">{author || '@User'}</span>
                {verified && <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                <span className="text-[0.6875rem] text-muted-foreground">{timeAgo || 'just now'}</span>
              </div>
              <p className="text-[0.8125rem] text-foreground leading-relaxed break-words">{text || 'Write your comment text...'}</p>
              <div className="flex items-center gap-4 text-[0.6875rem] text-muted-foreground pt-0.5">
                <span className="inline-flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {likes || '0'}</span>
                {hearted && <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />}
                {replies && <span className="text-sky-600 dark:text-sky-400 font-medium">{replies} replies</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <span className="text-[0.65625rem] text-muted-foreground">For tutorials, thumbnails &amp; mockups only — not a real YouTube screenshot.</span>
          <button
            type="button"
            onClick={() => void exportPng()}
            className="h-9 px-3.5 shrink-0 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export PNG
          </button>
        </div>
      </section>
    </div>
  );
}
