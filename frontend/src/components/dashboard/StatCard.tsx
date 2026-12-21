import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: string;
  className?: string;
}

export function StatCard({ title, value, description, icon: Icon, trend, className }: StatCardProps) {
  return (
    <Card
      className={cn(
        'group relative overflow-hidden transition-all duration-300',
        'hover:shadow-md hover:shadow-primary/10 hover:-translate-y-0.5 hover:border-primary/20',
        className
      )}
    >
      {/* Subtle gradient shimmer in top-right */}
      <div className="absolute -top-6 -right-6 h-20 w-20 rounded-full bg-primary/5 transition-all duration-500 group-hover:scale-150 group-hover:bg-primary/8" />

      <CardHeader className="flex flex-row items-center justify-between pb-2 relative">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 transition-all duration-200 group-hover:bg-primary/15">
          <Icon className="h-4 w-4 text-primary transition-transform duration-200 group-hover:scale-110" />
        </div>
      </CardHeader>

      <CardContent className="relative">
        <div className="text-3xl font-bold tracking-tight text-foreground">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{description}</p>
        )}
        {trend && (
          <p className="text-xs font-medium text-teal-400 mt-1.5 flex items-center gap-1">
            <span>↑</span> {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
