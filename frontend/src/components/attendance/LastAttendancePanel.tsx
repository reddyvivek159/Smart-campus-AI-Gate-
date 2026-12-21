import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Clock, Users, BookOpen, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AttendanceActivity {
  sessionId: string;
  courseCode: string;
  courseName: string;
  sessionNumber: number;
  markedAt: string; // ISO string
  studentCount: number;
  presentCount?: number;
  absentCount?: number;
  leaveCount?: number;
  topic?: string;
}

interface LastAttendancePanelProps {
  activity: AttendanceActivity[];
  facultyName: string;
  isLoading?: boolean;
  justSaved?: boolean; // flash green when attendance just submitted
}

/** Returns a human-readable relative time string updated every second */
function useRelativeTime(isoString: string | null) {
  const [label, setLabel] = useState('—');

  const compute = useCallback(() => {
    if (!isoString) { setLabel('—'); return; }
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 5)   return setLabel('Just now');
    if (diff < 60)  return setLabel(`${diff} seconds ago`);
    const m = Math.floor(diff / 60);
    if (m < 60)     return setLabel(`${m} minute${m !== 1 ? 's' : ''} ago`);
    const h = Math.floor(m / 60);
    if (h < 24)     return setLabel(`${h} hour${h !== 1 ? 's' : ''} ago`);
    const d = Math.floor(h / 24);
    return setLabel(`${d} day${d !== 1 ? 's' : ''} ago`);
  }, [isoString]);

  useEffect(() => {
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [compute]);

  return label;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

export function LastAttendancePanel({
  activity,
  facultyName,
  isLoading,
  justSaved,
}: LastAttendancePanelProps) {
  // Prefer the latest session that actually has saved records so a blank newly-created session
  // does not hide the most recent saved attendance activity.
  const latest = activity.find((a) => a.studentCount > 0) ?? activity[0] ?? null;
  const elapsedLabel = useRelativeTime(latest?.markedAt ?? null);

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* ── LAST ACTIVITY CARD ─────────────────────────────── */}
      <div
        className={cn(
          'rounded-xl border border-border bg-card transition-all duration-500',
          justSaved && 'border-primary/60 shadow-lg shadow-primary/20 ring-1 ring-primary/30'
        )}
      >
        {/* Header */}
        <div className={cn(
          'flex items-center gap-2 px-4 py-3 rounded-t-xl border-b border-border transition-colors duration-500',
          justSaved ? 'bg-primary/15' : 'bg-muted/50'
        )}>
          <div className={cn(
            'flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-500',
            justSaved ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          )}>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-foreground">
            Last Attendance Activity
          </p>
          {isLoading && (
            <RefreshCw className="h-3 w-3 ml-auto animate-spin text-muted-foreground" />
          )}
        </div>

        {/* Body */}
        <div className="px-4 py-4 space-y-3 text-sm">
          {!latest ? (
            <p className="text-muted-foreground text-xs text-center py-2">
              No attendance marked today yet
            </p>
          ) : (
            <>
              <Row
                label="Course"
                value={`${latest.courseCode} — ${latest.courseName}`}
                icon={<BookOpen className="h-3.5 w-3.5 text-primary" />}
              />
              <Row
                label="Last Marked"
                value={formatDate(latest.markedAt)}
                icon={<Clock className="h-3.5 w-3.5 text-primary" />}
              />
              <Row label="Time" value={formatTime(latest.markedAt)} />
              <Row label="Faculty" value={facultyName || '—'} />
              <Row
                label="Students"
                value={
                  latest.presentCount !== undefined && latest.absentCount !== undefined
                    ? `${latest.studentCount} (${latest.presentCount} P, ${latest.absentCount} A)`
                    : String(latest.studentCount)
                }
                icon={<Users className="h-3.5 w-3.5 text-primary" />}
              />

              {/* Status badge */}
              <div className="flex items-center gap-2 pt-1">
                <span className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-500',
                  justSaved
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-primary/15 text-primary'
                )}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {justSaved ? 'Attendance Saved Successfully' : 'Previously Saved'}
                </span>
              </div>

              {/* Live elapsed timer */}
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5">
                <Clock className="h-3 w-3" />
                <span>Elapsed: </span>
                <span className="font-semibold text-foreground">{elapsedLabel}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── TODAY'S HISTORY ────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
          <Clock className="h-4 w-4 text-primary" />
          <p className="text-xs font-bold uppercase tracking-widest text-foreground">
            Today's Attendance Records
          </p>
        </div>

        {activity.length === 0 ? (
          <p className="px-4 py-4 text-xs text-muted-foreground text-center">
            No records today
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {activity.slice(0, 5).map((a, i) => (
              <li
                key={a.sessionId}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 transition-colors',
                  i === 0 && justSaved ? 'bg-primary/8' : 'hover:bg-accent/30'
                )}
              >
                <span className="text-[11px] font-mono text-muted-foreground w-20 shrink-0">
                  {formatTime(a.markedAt)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {a.courseCode} — {a.courseName}
                  </p>
                  {a.topic && a.topic !== 'Class session' && (
                    <p className="text-[10px] text-muted-foreground truncate">{a.topic}</p>
                  )}
                </div>
                <span className="ml-auto text-[10px] text-muted-foreground shrink-0">
                  {a.studentCount} students
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({
  label, value, icon,
}: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-muted-foreground text-xs shrink-0 w-20">{label}</span>
      <span className="text-xs font-semibold text-foreground text-right flex items-center gap-1">
        {icon}{value}
      </span>
    </div>
  );
}
