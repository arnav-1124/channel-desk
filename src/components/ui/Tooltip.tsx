import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={150}>{children}</TooltipPrimitive.Provider>;
}

/** Themed global Tooltip - always stacked above drawers, dialogs & popovers (`z-[90]`). */
export function Tooltip({
  content,
  shortcut,
  side = 'right',
  disabled = false,
  children,
}: {
  content: ReactNode;
  shortcut?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  disabled?: boolean;
  children: ReactNode;
}) {
  if (disabled) return <>{children}</>;
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          className="z-[90] px-2.5 py-1.5 rounded-md bg-popover border border-border text-[0.6875rem] font-medium text-popover-foreground shadow-xl flex items-center gap-2 select-none"
        >
          <span>{content}</span>
          {shortcut && (
            <kbd className="px-1 py-px rounded-sm bg-secondary border border-border text-[0.59375rem] font-mono text-muted-foreground">
              {shortcut}
            </kbd>
          )}
          <TooltipPrimitive.Arrow className="fill-popover" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
