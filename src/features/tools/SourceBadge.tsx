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

const BADGE_CLASSES: Record<SourceBadgeType, string> = {
  'Exact Formula': 'bg-sky-500/12 border-sky-500/25 text-sky-700 dark:text-sky-300',
  'Live Public Data': 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-300',
  'Public Signal': 'bg-amber-500/12 border-amber-500/25 text-amber-700 dark:text-amber-300',
  'Your Studio File': 'bg-violet-500/12 border-violet-500/25 text-violet-700 dark:text-violet-300',
  'Community Est.': 'bg-rose-500/12 border-rose-500/25 text-rose-700 dark:text-rose-300',
};

export function SourceBadge({ type }: { type: SourceBadgeType }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[0.625rem] font-medium whitespace-nowrap ${BADGE_CLASSES[type]}`}>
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
  return <Icon className={`${className} shrink-0 ${tool.iconColor}`} />;
}
