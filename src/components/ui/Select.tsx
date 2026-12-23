import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

/** Crisp dark Radix Select replacing native OS `<select>` popups */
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
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={`inline-flex items-center justify-between gap-2 rounded-md border border-white/[0.1] bg-canvas text-ink-primary hover:border-white/[0.2] focus:outline-none focus:border-white/35 cursor-pointer transition-colors ${
          compact ? 'h-6 px-2 text-[10.5px]' : 'h-8 px-2.5 text-xs'
        } ${className}`}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className={compact ? 'w-3 h-3 text-ink-muted' : 'w-3.5 h-3.5 text-ink-muted'} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-[60] min-w-[var(--radix-select-trigger-width)] max-h-64 overflow-hidden rounded-lg border border-white/[0.12] bg-[#141417] shadow-[0_14px_36px_rgba(0,0,0,0.7)]"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs text-ink-secondary outline-none cursor-pointer data-[highlighted]:bg-white/[0.08] data-[highlighted]:text-white data-[state=checked]:text-white"
              >
                <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
