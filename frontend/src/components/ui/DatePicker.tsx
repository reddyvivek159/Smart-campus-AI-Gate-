/**
 * DatePicker — mini month calendar with past-date blocking.
 * Uses dayjs (already installed). Zero new dependencies.
 */
import { useState, useRef, useEffect } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { ChevronLeft, ChevronRight, CalendarDays, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DatePickerProps {
  value: string;                        // 'YYYY-MM-DD' or ''
  onChange: (val: string) => void;
  minDate?: string;                     // 'YYYY-MM-DD' — disable before this
  maxDate?: string;                     // 'YYYY-MM-DD' — disable after this
  placeholder?: string;
  label?: string;
  error?: string;
  id?: string;
}

const DAYS  = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const today = () => dayjs().startOf('day');

function buildCalendarDays(viewMonth: Dayjs): { date: Dayjs; thisMonth: boolean }[] {
  const start   = viewMonth.startOf('month');
  const end     = viewMonth.endOf('month');
  const cells: { date: Dayjs; thisMonth: boolean }[] = [];

  // Leading days from previous month
  for (let i = 0; i < start.day(); i++) {
    cells.push({ date: start.subtract(start.day() - i, 'day'), thisMonth: false });
  }
  // This month
  for (let d = 1; d <= end.date(); d++) {
    cells.push({ date: viewMonth.date(d), thisMonth: true });
  }
  // Trailing days
  const trailing = 42 - cells.length;
  for (let d = 1; d <= trailing; d++) {
    cells.push({ date: end.add(d, 'day'), thisMonth: false });
  }
  return cells;
}

export function DatePicker({
  value, onChange, minDate, maxDate, placeholder = 'Select date', label, error, id,
}: DatePickerProps) {
  const parsed      = value ? dayjs(value) : null;
  const [open, setOpen]       = useState(false);
  const [view, setView]       = useState<Dayjs>(parsed ?? today());
  const containerRef          = useRef<HTMLDivElement>(null);

  const min = minDate ? dayjs(minDate).startOf('day') : today();
  const max = maxDate ? dayjs(maxDate).startOf('day') : null;

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const isDisabled = (d: Dayjs) => {
    if (d.isBefore(min)) return true;
    if (max && d.isAfter(max)) return true;
    return false;
  };

  const select = (d: Dayjs) => {
    if (isDisabled(d)) return;
    onChange(d.format('YYYY-MM-DD'));
    setOpen(false);
  };

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  const display = parsed ? parsed.format('DD MMM YYYY') : '';

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-foreground mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger input */}
      <button
        id={id}
        type="button"
        onClick={() => { setOpen(!open); if (!open && parsed) setView(parsed); }}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-lg border px-3 text-sm',
          'transition-all duration-150 cursor-pointer text-left',
          error
            ? 'border-red-500/60 bg-red-500/5 focus:ring-red-500/40'
            : 'border-input bg-background hover:border-primary/40 focus:border-primary/50 focus:ring-2 focus:ring-ring/60',
          !display && 'text-muted-foreground'
        )}
      >
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
          {display || placeholder}
        </span>
        {display && (
          <span
            onClick={clear}
            className="text-muted-foreground hover:text-foreground transition-colors ml-2"
            role="button"
            aria-label="Clear date"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {/* Error */}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}

      {/* Calendar dropdown */}
      {open && (
        <div className="absolute top-full mt-2 left-0 z-50 w-72 rounded-xl border border-border bg-card shadow-2xl shadow-black/30 p-4">

          {/* Month navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setView((v) => v.subtract(1, 'month'))}
              className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setView(today())}
                className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
              >
                {view.format('MMMM YYYY')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setView((v) => v.add(1, 'month'))}
              className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-[11px] font-bold text-muted-foreground py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Date cells */}
          <div className="grid grid-cols-7 gap-px">
            {buildCalendarDays(view).map(({ date, thisMonth }, i) => {
              const disabled   = isDisabled(date);
              const isToday    = date.isSame(today(), 'day');
              const isSelected = parsed && date.isSame(parsed, 'day');
              const isPast     = date.isBefore(today());

              return (
                <button
                  key={i}
                  type="button"
                  disabled={disabled}
                  onClick={() => select(date)}
                  className={cn(
                    'relative flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium',
                    'transition-all duration-100',

                    // Not this month — very faint
                    !thisMonth && 'text-muted-foreground/25',

                    // Past dates — greyed out, no pointer
                    isPast && thisMonth && !isSelected && 'text-muted-foreground/40 cursor-not-allowed line-through',
                    disabled && 'cursor-not-allowed opacity-40',

                    // Today ring
                    isToday && !isSelected && 'ring-1 ring-primary/50 text-primary font-bold',

                    // Selected
                    isSelected && 'bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/30 scale-105',

                    // Hover (only enabled)
                    !disabled && !isSelected && thisMonth && !isPast && 'hover:bg-accent hover:text-accent-foreground cursor-pointer',
                  )}
                  aria-label={date.format('DD MMM YYYY')}
                  aria-disabled={disabled}
                  aria-pressed={isSelected ?? false}
                >
                  {date.date()}
                  {/* Today dot */}
                  {isToday && !isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
            <p className="text-[10px] text-muted-foreground">
              {minDate ? `From ${dayjs(minDate).format('DD MMM YYYY')}` : 'Today or future dates only'}
            </p>
            <button
              type="button"
              onClick={() => { select(today()); }}
              disabled={isDisabled(today())}
              className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-40 disabled:no-underline"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
