import {
  AlertTriangle,
  AudioLines,
  BadgeCheck,
  BarChart3,
  CheckSquare,
  Clock,
  Columns2,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  HardDriveUpload,
  HeartHandshake,
  Hash,
  Image as ImageIcon,
  ImageDown,
  Info,
  Link2,
  ListOrdered,
  Maximize2,
  MessageSquare,
  MonitorPlay,
  QrCode,
  Quote,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  ThumbsUp,
  Type,
  UserCircle2,
  UserPlus,
} from 'lucide-react';
import type { SourceBadgeType, ToolDefinition } from '@/lib/toolCatalog';

const BADGE_DOT: Record<SourceBadgeType, string> = {
  'Exact Formula': 'bg-muted-foreground',
  'Live Public Data': 'bg-emerald-500',
  'Public Signal': 'bg-amber-500',
  'Your Studio File': 'bg-foreground',
  'Community Est.': 'bg-amber-500',
};

export function SourceBadge({ type }: { type: SourceBadgeType }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-border bg-secondary/60 text-[0.625rem] font-medium text-muted-foreground whitespace-nowrap">
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${BADGE_DOT[type]}`} />
      {type}
    </span>
  );
}

const ICONS: Record<ToolDefinition['iconKey'], typeof Tag> = {
  dollar: DollarSign,
  clock: Clock,
  heart: HeartHandshake,
  shield: ShieldCheck,
  alert: AlertTriangle,
  sheet: FileSpreadsheet,
  tag: Tag,
  info: Info,
  id: Hash,
  badge: BadgeCheck,
  search: Search,
  thumbs: ThumbsUp,
  download: Download,
  image: ImageIcon,
  link: Link2,
  quote: Quote,
  chapters: ListOrdered,
  clean: Sparkles,
  qr: QrCode,
  feed: MonitorPlay,
  comment: MessageSquare,
  channelCard: UserCircle2,
  titleCheck: Type,
  subLink: UserPlus,
  shortsPack: Smartphone,
  audit: CheckSquare,
  ratio: Maximize2,
  mediaKit: Film,
  abCompare: Columns2,
  descTemplate: FileText,
  bitrate: HardDriveUpload,
  rpmChart: BarChart3,
  audioConvert: AudioLines,
  imageConvert: ImageDown,
};

export function ToolIcon({ tool, className = 'w-4 h-4' }: { tool: ToolDefinition; className?: string }) {
  const Icon = ICONS[tool.iconKey];
  return <Icon className={`${className} shrink-0 text-foreground`} />;
}
