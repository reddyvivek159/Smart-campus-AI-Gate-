import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { attendanceService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getApiErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/utils';
import { RefreshCw, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';

interface CourseWise {
  courseId: string;
  courseCode: string;
  courseName: string;
  classAttended: number;
  attendedHours: number;
  totalClass: number;
  totalHours: number;
  percentage: number;
}

interface AttendanceRecord {
  _id: string;
  status: string;
  session?: { sessionDate: string; sessionNumber: number; topic?: string };
  course?: { courseCode: string; courseName: string };
}

function PctBadge({ pct }: { pct: number }) {
  const color =
    pct >= 75 ? 'bg-emerald-600 text-white' :
    pct >= 50 ? 'bg-amber-500 text-white' :
                'bg-red-600 text-white';
  return (
    <span className={cn('inline-flex items-center rounded px-2.5 py-0.5 text-xs font-bold', color)}>
      {pct} %
    </span>
  );
}

export default function StudentAttendancePage() {
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['my-attendance'],
    queryFn: async () => {
      const res = await attendanceService.getMyAttendance();
      const body = res.data as {
        success?: boolean;
        message?: string;
        summary?: { percentage: number; present: number; absent: number; leave: number; total: number };
        courseWise?: CourseWise[];
        records?: AttendanceRecord[];
      };
      if (body?.success === false) throw new Error(body.message || 'Failed to load attendance');
      return body;
    },
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    refetchInterval: 30_000,
    staleTime: 0,
  });

  const courseWise: CourseWise[] = data?.courseWise ?? [];
  const allRecords: AttendanceRecord[] = data?.records ?? [];
  const summary = data?.summary;

  const recordsByCourse = (courseId: string) =>
    allRecords.filter((r) => {
      const cid = typeof r.course === 'object' ? (r.course as { _id?: string } | null)?._id : undefined;
      return cid === courseId || String(r.course) === courseId;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">My Attendance</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-1.5"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {isError ? (
        <Card>
          <CardContent className="pt-6 space-y-3">
            <p className="text-sm text-red-500">{getApiErrorMessage(error)}</p>
            <button type="button" className="text-sm text-primary underline" onClick={() => refetch()}>
              Try again
            </button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <>
          {/* Overall summary row */}
          {summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Overall %', value: `${summary.percentage}%`, color: 'text-primary' },
                { label: 'Present', value: summary.present, color: 'text-emerald-500' },
                { label: 'Absent', value: summary.absent, color: 'text-red-500' },
                { label: 'Leave', value: summary.leave, color: 'text-amber-500' },
              ].map((s) => (
                <Card key={s.label}>
                  <CardContent className="pt-4 pb-3">
                    <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Attendance Report table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-primary" />
                Attendance Report
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {courseWise.length === 0 ? (
                <p className="px-6 py-6 text-muted-foreground text-sm">
                  No attendance records yet. Faculty needs to mark attendance for your enrolled courses.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/60 text-left">
                          <th className="px-4 py-3 font-semibold text-muted-foreground w-12">S No.</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground w-28">
                            <span className="flex items-center gap-1 cursor-pointer select-none">
                              Course Code
                            </span>
                          </th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground">Course Name</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center">Class Attended</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center">Attended Hours</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center">Total Class</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center">Total Hours</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center w-16">%</th>
                          <th className="px-4 py-3 font-semibold text-muted-foreground text-center w-20">View</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courseWise.map((c, i) => {
                          const isExpanded = expandedCourse === c.courseId;
                          const courseRecords = recordsByCourse(c.courseId);
                          return (
                            <Fragment key={c.courseId}>
                              <tr
                                className={cn(
                                  'border-b transition-colors',
                                  isExpanded ? 'bg-primary/5' : 'hover:bg-accent/30'
                                )}
                              >
                                <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                                <td className="px-4 py-3 font-mono font-medium text-foreground">{c.courseCode}</td>
                                <td className="px-4 py-3 text-foreground">{c.courseName}</td>
                                <td className="px-4 py-3 text-center font-medium">{c.classAttended}</td>
                                <td className="px-4 py-3 text-center font-medium">{c.attendedHours}</td>
                                <td className="px-4 py-3 text-center font-medium">{c.totalClass}</td>
                                <td className="px-4 py-3 text-center font-medium">{c.totalHours}</td>
                                <td className="px-4 py-3 text-center">
                                  <PctBadge pct={c.percentage} />
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-3 text-xs border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                                    onClick={() =>
                                      setExpandedCourse(isExpanded ? null : c.courseId)
                                    }
                                  >
                                    {isExpanded ? (
                                      <span className="flex items-center gap-1">Hide <ChevronUp className="h-3 w-3" /></span>
                                    ) : (
                                      <span className="flex items-center gap-1">Details <ChevronDown className="h-3 w-3" /></span>
                                    )}
                                  </Button>
                                </td>
                              </tr>

                              {/* Expanded detail rows */}
                              {isExpanded && (
                                <tr key={`${c.courseId}-detail`} className="bg-muted/30">
                                  <td colSpan={9} className="px-6 py-4">
                                    <div className="rounded-lg border border-border overflow-hidden">
                                      <div className="px-4 py-2 bg-muted/60 flex items-center gap-2 border-b">
                                        <BookOpen className="h-4 w-4 text-primary" />
                                        <span className="text-xs font-bold uppercase tracking-wide">
                                          {c.courseCode} — Session History
                                        </span>
                                      </div>
                                      {courseRecords.length === 0 ? (
                                        <p className="px-4 py-3 text-sm text-muted-foreground">
                                          No session records available
                                        </p>
                                      ) : (
                                        <table className="w-full text-xs">
                                          <thead>
                                            <tr className="border-b text-left text-muted-foreground">
                                              <th className="px-4 py-2 font-semibold">Session</th>
                                              <th className="px-4 py-2 font-semibold">Date</th>
                                              <th className="px-4 py-2 font-semibold">Topic</th>
                                              <th className="px-4 py-2 font-semibold text-center">Status</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {courseRecords.map((r) => (
                                              <tr key={r._id} className="border-b last:border-0 hover:bg-accent/20">
                                                <td className="px-4 py-2 text-muted-foreground">
                                                  #{r.session?.sessionNumber ?? '—'}
                                                </td>
                                                <td className="px-4 py-2">
                                                  {r.session?.sessionDate
                                                    ? new Date(r.session.sessionDate).toLocaleDateString('en-IN', {
                                                        day: '2-digit', month: 'short', year: 'numeric',
                                                      })
                                                    : '—'}
                                                </td>
                                                <td className="px-4 py-2 text-muted-foreground">
                                                  {r.session?.topic || 'Class session'}
                                                </td>
                                                <td className="px-4 py-2 text-center">
                                                  <Badge
                                                    variant={
                                                      r.status === 'present' ? 'success' :
                                                      r.status === 'leave'   ? 'warning' : 'danger'
                                                    }
                                                    className="capitalize"
                                                  >
                                                    {r.status}
                                                  </Badge>
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer count */}
                  <div className="px-4 py-3 border-t text-xs text-muted-foreground">
                    Showing 1 to {courseWise.length} of {courseWise.length} {courseWise.length === 1 ? 'entry' : 'entries'}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
