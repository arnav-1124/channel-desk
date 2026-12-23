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
      className="relative w-9 h-5 rounded-full bg-white/[0.12] data-[state=checked]:bg-emerald-500 transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
    >
      <SwitchPrimitive.Thumb className="block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform translate-x-0.5 data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  );
}
