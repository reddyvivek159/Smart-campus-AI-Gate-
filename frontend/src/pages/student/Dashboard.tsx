import { useQuery } from '@tanstack/react-query';
import { StatCard } from '@/components/dashboard/StatCard';
import { useAuthStore } from '@/store/authStore';
import { courseService, attendanceService, leaveService } from '@/services';
import { getAttendanceColor } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';
import { ClipboardCheck, FileText, BookOpen, QrCode } from 'lucide-react';

export default function StudentDashboard() {
  const user = useAuthStore((s) => s.user);

  const { data: attendance } = useQuery({
    queryKey: ['my-attendance'],
    queryFn: () => attendanceService.getMyAttendance().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchInterval: 30000, // auto-refresh every 30s in case faculty just marked
  });

  const { data: leaves } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: () => leaveService.getMyLeaves().then((r) => r.data),
  });

  const { data: myCoursesData } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });

  const pct = attendance?.summary?.percentage ?? 0;
  const enrolledCount = myCoursesData?.courses?.length ?? attendance?.courses?.length ?? 0;
  const pendingLeaves = leaves?.leaves?.filter((l: { status: string }) => l.status.includes('pending') || l.status === 'under_review').length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user?.profile?.fullName || 'Student'}</h1>
        <p className="text-muted-foreground">{user?.profile?.registerNumber} • {user?.profile?.department?.name}</p>
      </div>

      <HomeCalendarAnnouncements />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Attendance" value={`${pct}%`} icon={ClipboardCheck} description="Current semester" />
        <StatCard title="Pending Leaves" value={pendingLeaves} icon={FileText} />
        <StatCard title="Courses" value={enrolledCount} icon={BookOpen} />
        <StatCard title="QR Passes" value={leaves?.leaves?.filter((l: { status: string }) => l.status === 'approved').length ?? 0} icon={QrCode} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Attendance Overview</CardTitle></CardHeader>
          <CardContent>
            <div className={`inline-flex px-4 py-2 rounded-lg font-bold text-lg ${getAttendanceColor(pct)}`}>
              {pct}% Attendance
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm"><span>Present</span><span>{attendance?.summary?.present ?? 0}</span></div>
              <div className="flex justify-between text-sm"><span>Absent</span><span>{attendance?.summary?.absent ?? 0}</span></div>
              <div className="flex justify-between text-sm"><span>Leave</span><span>{attendance?.summary?.leave ?? 0}</span></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent Leave Requests</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(leaves?.leaves ?? []).slice(0, 5).map((leave: { _id: string; leaveType: string; status: string; fromDate: string }) => (
                <div key={leave._id} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <p className="font-medium capitalize">{leave.leaveType}</p>
                    <p className="text-xs text-muted-foreground">{new Date(leave.fromDate).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={leave.status === 'approved' ? 'success' : leave.status === 'rejected' ? 'danger' : 'warning'}>
                    {leave.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              ))}
              {!leaves?.leaves?.length && <p className="text-muted-foreground text-sm">No leave requests yet</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
