import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Tooltip } from './Tooltip';

/**
 * IconButton enforces a required `tooltip` prop at the TypeScript level
 * so no icon-only button anywhere in ChannelDesk can ship without a hover explanation.
 */
export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    tooltip: string;
    shortcut?: string;
    side?: 'top' | 'right' | 'bottom' | 'left';
    children: ReactNode;
  }
>(function IconButton({ tooltip, shortcut, side = 'bottom', className = '', type = 'button', children, ...rest }, ref) {
  return (
    <Tooltip content={tooltip} shortcut={shortcut} side={side}>
      <button
        ref={ref}
        type={type}
        aria-label={rest['aria-label'] ?? tooltip}
        className={`inline-flex shrink-0 aspect-square items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
        {...rest}
      >
        {children}
      </button>
    </Tooltip>
  );
});
