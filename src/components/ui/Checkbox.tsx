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
      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isActive
          ? 'bg-primary border-primary text-primary-foreground'
          : 'bg-background border-input hover:border-foreground/40 text-transparent'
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
