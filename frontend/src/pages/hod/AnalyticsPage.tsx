import { useQuery } from '@tanstack/react-query';
import { hodService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function HodAnalyticsPage() {
  const { data: analytics } = useQuery({
    queryKey: ['hod-analytics'],
    queryFn: () => hodService.getAnalytics().then((r) => r.data),
  });

  const { data: facultyData, isLoading: loadingFaculty } = useQuery({
    queryKey: ['hod-faculty'],
    queryFn: () => hodService.getFaculty().then((r) => r.data),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['hod-students'],
    queryFn: () => hodService.getStudents().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Department Analytics</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{analytics?.students ?? 0}</p><p className="text-sm text-muted-foreground">Students</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{analytics?.faculty ?? 0}</p><p className="text-sm text-muted-foreground">Faculty</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{analytics?.attendanceRate ?? 0}%</p><p className="text-sm text-muted-foreground">Attendance</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{analytics?.pendingLeaves ?? 0}</p><p className="text-sm text-muted-foreground">Pending Leaves</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Faculty ({facultyData?.faculty?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {loadingFaculty ? <p>Loading...</p> : (
            <ul className="space-y-2">
              {(facultyData?.faculty ?? []).map((f: { _id: string; name: string; employeeId: string; designation?: string }) => (
                <li key={f._id} className="border-b pb-2">{f.name} ({f.employeeId}) — {f.designation || 'Faculty'}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Students ({studentsData?.students?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-1 max-h-64 overflow-auto text-sm">
            {(studentsData?.students ?? []).slice(0, 30).map((s: { _id: string; fullName: string; registerNumber: string }) => (
              <li key={s._id}>{s.registerNumber} — {s.fullName}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
