import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

export function Badge({ className, variant = 'default', ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'success' | 'warning' | 'danger' | 'secondary' }) {
  const variants = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    warning: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    secondary: 'bg-secondary text-secondary-foreground',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', variants[variant], className)} {...props} />
  );
}
