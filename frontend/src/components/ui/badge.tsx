import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'secondary' | 'outline';

export function Badge({
  className,
  variant = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  const variants: Record<BadgeVariant, string> = {
    default:   'bg-primary/10 text-primary border border-primary/20',
    success:   'bg-teal-500/15 text-teal-400 border border-teal-500/25',
    warning:   'bg-amber-500/15 text-amber-400 border border-amber-500/25',
    danger:    'bg-red-500/15 text-red-400 border border-red-500/25',
    secondary: 'bg-secondary text-secondary-foreground border border-secondary',
    outline:   'bg-transparent text-foreground border border-border',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
