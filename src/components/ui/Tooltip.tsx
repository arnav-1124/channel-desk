import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={180}>{children}</TooltipPrimitive.Provider>;
}

/** Crisp dark Vercel/Supabase-style tooltip replacing ugly native browser `title` attributes */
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
          className="z-50 px-2.5 py-1.5 rounded-md bg-[#1a1a1f] border border-white/[0.12] text-[11px] font-medium text-[#ededef] shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center gap-2 select-none"
        >
          <span>{content}</span>
          {shortcut && (
            <kbd className="px-1 py-px rounded bg-white/[0.08] border border-white/[0.1] text-[9.5px] font-mono text-ink-secondary">
              {shortcut}
            </kbd>
          )}
          <TooltipPrimitive.Arrow className="fill-[#1a1a1f]" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
