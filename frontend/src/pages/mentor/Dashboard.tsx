import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { mentorService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, FileText, Users } from 'lucide-react';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function MentorDashboard() {
  const user = useAuthStore((s) => s.user);

  const { data: students } = useQuery({
    queryKey: ['mentor-students'],
    queryFn: () => mentorService.getStudents().then((r) => r.data),
  });

  const { data: report } = useQuery({
    queryKey: ['mentor-report'],
    queryFn: () => mentorService.getReport().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mentor Dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user?.profile?.name || user?.email}</p>
      </div>
      <HomeCalendarAnnouncements />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Assigned Students" value={students?.students?.length ?? 0} icon={Users} />
        <StatCard title="Pending Leave Approvals" value={report?.report?.pendingLeaves ?? 0} icon={FileText} />
        <StatCard title="Approved Leaves" value={report?.report?.approvedLeaves ?? 0} icon={GraduationCap} />
      </div>
      <div className="flex gap-2 flex-wrap">
        <Link to="/mentor/students"><Button>View Students</Button></Link>
        <Link to="/mentor/leaves"><Button variant="outline">Approve Leaves</Button></Link>
      </div>
      <Card>
        <CardHeader><CardTitle>Assigned Students</CardTitle></CardHeader>
        <CardContent>
          {(students?.students ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No students assigned yet. An admin must assign mentees under{' '}
              <strong>Admin → Mentor Assignments</strong> (same department as you).
            </p>
          ) : (
            <ul className="space-y-2">
              {(students?.students ?? []).slice(0, 8).map((s: { _id: string; fullName: string; registerNumber: string }) => (
                <li key={s._id} className="border-b pb-2">{s.fullName} — {s.registerNumber}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
