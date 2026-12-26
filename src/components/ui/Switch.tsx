import * as SwitchPrimitive from '@radix-ui/react-switch';

/** Sleek dark Radix Switch toggle */
export function Switch({
  checked,
  onCheckedChange,
  ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel?: string;
}) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className="relative w-9 h-5 rounded-full bg-secondary border border-border data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <SwitchPrimitive.Thumb className="block w-3.5 h-3.5 rounded-full bg-foreground data-[state=checked]:bg-primary-foreground shadow transition-transform translate-x-0.5 data-[state=checked]:translate-x-[17px]" />
    </SwitchPrimitive.Root>
  );
}
