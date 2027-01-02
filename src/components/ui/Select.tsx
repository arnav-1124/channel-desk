import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  /** Optional rich visual content (e.g. color swatches next to preset name) */
  render?: ReactNode;
  /** Greyed out, unselectable option with not-allowed cursor */
  disabled?: boolean;
  /** Optional short muted tag shown on the right when disabled (e.g. "Full Engine") */
  hint?: string;
}

/** Themed Radix Select — always renders above drawers & dialogs (`z-[75]`). */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  className = '',
  compact = false,
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  const active = options.find((o) => o.value === value);
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={`inline-flex items-center justify-between gap-2 rounded-md border border-input bg-background text-foreground hover:border-ring focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer transition-colors ${
          compact ? 'h-6 px-2 text-[0.65625rem]' : 'h-8 px-2.5 text-xs'
        } ${className}`}
      >
        <span className="truncate flex items-center gap-2">
          {active?.render ? active.render : <SelectPrimitive.Value placeholder={placeholder} />}
        </span>
        <SelectPrimitive.Icon>
          <ChevronDown className={compact ? 'w-3 h-3 text-muted-foreground shrink-0' : 'w-3.5 h-3.5 text-muted-foreground shrink-0'} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-[75] min-w-[var(--radix-select-trigger-width)] max-h-72 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="relative flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground outline-none cursor-pointer data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=checked]:text-foreground data-[state=checked]:font-medium data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed data-[disabled]:pointer-events-auto data-[disabled]:hover:bg-transparent"
              >
                <SelectPrimitive.ItemText>
                  {opt.render ?? opt.label}
                </SelectPrimitive.ItemText>
                <span className="flex items-center gap-1.5 shrink-0">
                  {opt.hint && (
                    <span className="text-[0.5625rem] font-mono uppercase tracking-wider px-1 py-px rounded-sm border border-border bg-secondary text-muted-foreground">
                      {opt.hint}
                    </span>
                  )}
                  <SelectPrimitive.ItemIndicator>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </SelectPrimitive.ItemIndicator>
                </span>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
