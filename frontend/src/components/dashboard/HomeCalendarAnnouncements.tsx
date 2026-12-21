import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { announcementService } from '@/services';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Bell, ChevronLeft, ChevronRight, Download, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Campus holidays & events (can move to API later) */
const CAMPUS_EVENTS: { date: string; title: string }[] = [
  { date: '2026-01-26', title: 'Republic Day' },
  { date: '2026-05-01', title: 'Labour Day' },
  { date: '2026-08-15', title: 'Independence Day' },
  { date: '2026-10-02', title: 'Gandhi Jayanti' },
  { date: '2026-12-25', title: 'Christmas' },
];

interface AnnouncementItem {
  _id: string;
  title: string;
  content: string;
  pdfUrl?: string;
  imageUrl?: string;
  createdAt: string;
}

export function HomeCalendarAnnouncements() {
  const [viewDate, setViewDate] = useState(dayjs());

  const { data, isLoading } = useQuery({
    queryKey: ['home-announcements'],
    queryFn: () => announcementService.getAll().then((r) => r.data),
  });

  const announcements: AnnouncementItem[] = data?.announcements ?? [];

  const eventDates = useMemo(() => {
    const map = new Map<string, string[]>();
    CAMPUS_EVENTS.forEach((e) => {
      const key = dayjs(e.date).format('YYYY-MM-DD');
      map.set(key, [...(map.get(key) ?? []), e.title]);
    });
    announcements.forEach((a) => {
      const key = dayjs(a.createdAt).format('YYYY-MM-DD');
      map.set(key, [...(map.get(key) ?? []), a.title]);
    });
    return map;
  }, [announcements]);

  const startOfMonth = viewDate.startOf('month');
  const startDay = startOfMonth.day();
  const daysInMonth = viewDate.daysInMonth();

  const cells: { date: dayjs.Dayjs; inMonth: boolean }[] = [];
  for (let i = startDay - 1; i >= 0; i--) {
    const d = startOfMonth.subtract(i + 1, 'day');
    cells.push({ date: d, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: viewDate.date(d), inMonth: true });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({ date: viewDate.endOf('month').add(d, 'day'), inMonth: false });
  }

  const selectedKey = viewDate.format('YYYY-MM-DD');
  const dayEvents = eventDates.get(selectedKey) ?? [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card className="overflow-hidden border-border shadow-md p-0 gap-0">
        <div className="flex items-center justify-between bg-gradient-to-r from-primary to-primary/80 text-white px-4 py-2.5">
          <div className="flex items-center gap-2 font-semibold text-sm tracking-wide">
            <Calendar className="h-4 w-4" />
            HOLIDAY &amp; EVENTS
          </div>
          <Maximize2 className="h-4 w-4 opacity-80" />
        </div>
        <CardContent className="p-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewDate((d) => d.subtract(1, 'month'))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setViewDate(dayjs())}
              >
                Today
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewDate((d) => d.add(1, 'month'))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <span className="text-sm font-medium text-foreground">
              {viewDate.format('MM/DD/YYYY')}
            </span>
            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-1 rounded">
              Month
            </span>
          </div>

          <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-border/40 border border-border rounded overflow-hidden">
            {cells.map(({ date, inMonth }) => {
              const key = date.format('YYYY-MM-DD');
              const hasEvent = eventDates.has(key);
              const isToday = date.isSame(dayjs(), 'day');
              const isSelected = key === selectedKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewDate(date)}
                  className={cn(
                    'min-h-[52px] p-1 text-left text-sm bg-card hover:bg-accent/50 transition-colors',
                    !inMonth && 'text-muted-foreground bg-muted/40',
                    isToday && 'ring-2 ring-inset ring-primary',
                    isSelected && inMonth && 'bg-primary/8'
                  )}
                >
                  <span className={cn('font-medium', inMonth ? 'text-foreground' : 'text-muted-foreground/40')}>
                    {date.date()}
                  </span>
                  {hasEvent && inMonth && (
                    <span className="block w-1.5 h-1.5 rounded-full bg-primary mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
          {dayEvents.length > 0 && (
            <div className="mt-3 p-2 rounded-lg bg-primary/8 border border-primary/15 text-sm">
              <p className="font-medium text-primary/90 mb-1">{viewDate.format('DD MMM YYYY')}</p>
              <ul className="list-disc list-inside text-primary/70 space-y-0.5">
                {dayEvents.map((t) => (
                  <li key={t} className="truncate">{t}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-border shadow-md p-0 gap-0 flex flex-col max-h-[480px]">
        <div className="flex items-center justify-between bg-gradient-to-r from-rose-500 to-rose-600 text-white px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2 font-semibold text-sm tracking-wide">
            <Bell className="h-4 w-4" />
            NOTIFICATION
          </div>
          <Maximize2 className="h-4 w-4 opacity-80" />
        </div>
        <CardContent className="p-0 overflow-y-auto flex-1">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading announcements...</p>
          ) : announcements.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No announcements from principal yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {announcements.map((a) => (
                <li key={a._id} className="p-4 flex gap-3 hover:bg-accent/40 transition-colors">
                  <div className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white text-xs font-bold">
                    P
                  </div>
                  <div className="flex-1 min-w-0 border-l-2 border-primary/40 pl-3">
                    <p className="text-sm font-semibold text-foreground">
                      Principal
                      <span className="font-normal text-muted-foreground">
                        {' '}on {dayjs(a.createdAt).format('DD/MM/YYYY')}
                      </span>
                    </p>
                    <p className="text-sm font-medium text-foreground mt-1">{a.title}</p>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{a.content}</p>
                    {(a.pdfUrl || a.imageUrl) && (
                      <a
                        href={a.pdfUrl || a.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/15 px-2 py-1 rounded transition-colors"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
