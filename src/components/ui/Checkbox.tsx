import { Check, Minus } from 'lucide-react';

/** Zero-dependency shadcn/ui-style dark Checkbox with indeterminate support */
export function Checkbox({
  checked,
  indeterminate = false,
  onCheckedChange,
  ariaLabel,
  className = '',
}: {
  checked: boolean;
  indeterminate?: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const isActive = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      onClick={() => onCheckedChange(!checked)}
      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
        isActive
          ? 'bg-white border-white text-black'
          : 'bg-canvas border-white/[0.2] hover:border-white/[0.4] text-transparent'
      } ${className}`}
    >
      {indeterminate ? (
        <Minus className="w-3 h-3 stroke-[2.8]" />
      ) : checked ? (
        <Check className="w-3 h-3 stroke-[2.8]" />
      ) : null}
    </button>
  );
}
