import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { hodService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Users, BookOpen, ClipboardCheck, FileText, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

const LOW_ATTENDANCE_THRESHOLD = 75;

export default function HodAnalyticsPage() {
  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['hod-analytics'],
    queryFn: () => hodService.getAnalytics().then((r) => r.data),
    staleTime: 60_000,
  });

  const { data: facultyData, isLoading: loadingFaculty } = useQuery({
    queryKey: ['hod-faculty'],
    queryFn: () => hodService.getFaculty().then((r) => r.data),
    staleTime: 60_000,
  });

  const { data: studentsData, isLoading: loadingStudents } = useQuery({
    queryKey: ['hod-students'],
    queryFn: () => hodService.getStudents().then((r) => r.data),
    staleTime: 60_000,
  });

  // WEB-265: low attendance alert list — memoized, stable render
  const lowAttendanceStudents = useMemo(() => {
    const students: { _id: string; fullName: string; registerNumber: string; attendancePercentage?: number }[] =
      studentsData?.students ?? [];
    return students
      .filter((s) => (s.attendancePercentage ?? 100) < LOW_ATTENDANCE_THRESHOLD)
      .sort((a, b) => (a.attendancePercentage ?? 0) - (b.attendancePercentage ?? 0));
  }, [studentsData]);

  const isAnyLoading = loadingAnalytics || loadingFaculty || loadingStudents;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold">Department Analytics</h1>
        {isAnyLoading && (
          <RefreshCw
            data-testid="analytics-loading"
            aria-label="Loading analytics"
            className="h-4 w-4 animate-spin text-muted-foreground"
          />
        )}
      </div>

      {/* Overview stats */}
      <div
        id="analytics-stats"
        data-testid="analytics-stats"
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {[
          { label: 'Students',      value: analytics?.students      ?? 0, icon: Users },
          { label: 'Faculty',       value: analytics?.faculty       ?? 0, icon: BookOpen },
          { label: 'Attendance %',  value: `${analytics?.attendanceRate ?? 0}%`, icon: ClipboardCheck },
          { label: 'Pending Leaves',value: analytics?.pendingLeaves ?? 0, icon: FileText },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* WEB-265: Low Attendance Alert list — always rendered with stable testid */}
      <Card
        id="low-attendance-card"
        data-testid="low-attendance-card"
        className={cn(
          'transition-colors duration-300',
          lowAttendanceStudents.length > 0 && 'border-amber-500/40'
        )}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle
              id="low-attendance-icon"
              data-testid="low-attendance-icon"
              className={cn(
                'h-5 w-5',
                lowAttendanceStudents.length > 0 ? 'text-amber-500' : 'text-muted-foreground'
              )}
            />
            Low Attendance Alert
            {!loadingStudents && (
              <Badge
                id="low-attendance-count"
                data-testid="low-attendance-count"
                variant={lowAttendanceStudents.length > 0 ? 'warning' : 'secondary'}
              >
                {lowAttendanceStudents.length} student{lowAttendanceStudents.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingStudents ? (
            <div
              data-testid="low-attendance-loading"
              aria-busy="true"
              className="space-y-2"
            >
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 rounded skeleton" />
              ))}
            </div>
          ) : lowAttendanceStudents.length === 0 ? (
            <p
              data-testid="low-attendance-empty"
              className="text-sm text-muted-foreground py-2"
            >
              All students meet the {LOW_ATTENDANCE_THRESHOLD}% attendance requirement ✓
            </p>
          ) : (
            <div
              id="low-attendance-list"
              data-testid="low-attendance-list"
              className="space-y-2 max-h-72 overflow-y-auto"
            >
              {lowAttendanceStudents.map((s) => (
                <div
                  key={s._id}
                  data-testid={`low-attendance-row-${s._id}`}
                  className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2"
                >
                  <div>
                    <span className="text-sm font-medium">{s.fullName}</span>
                    <span className="text-xs text-muted-foreground ml-2">({s.registerNumber})</span>
                  </div>
                  <Badge variant="warning" className="text-xs">
                    {s.attendancePercentage ?? 0}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Faculty list */}
      <Card>
        <CardHeader>
          <CardTitle>Faculty ({facultyData?.faculty?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingFaculty ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : (
            <ul className="space-y-2">
              {(facultyData?.faculty ?? []).map((f: { _id: string; name: string; employeeId: string; designation?: string }) => (
                <li key={f._id} className="py-1 text-sm">
                  {f.name} ({f.employeeId}) — {f.designation || 'Faculty'}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Students list */}
      <Card>
        <CardHeader>
          <CardTitle>Students ({studentsData?.students?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <ul
            data-testid="students-list"
            className="space-y-1 max-h-64 overflow-auto text-sm"
          >
            {(studentsData?.students ?? []).slice(0, 30).map((s: {
              _id: string; fullName: string; registerNumber: string; attendancePercentage?: number;
            }) => (
              <li key={s._id} className="flex justify-between">
                <span>{s.registerNumber} — {s.fullName}</span>
                <span className={cn(
                  'text-xs',
                  (s.attendancePercentage ?? 100) < LOW_ATTENDANCE_THRESHOLD
                    ? 'text-amber-500 font-semibold'
                    : 'text-muted-foreground'
                )}>
                  {s.attendancePercentage ?? 100}%
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
