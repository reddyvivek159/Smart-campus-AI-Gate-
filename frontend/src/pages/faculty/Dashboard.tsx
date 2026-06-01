import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { analyticsService, courseService, leaveService } from '@/services';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, ClipboardCheck, FileText, GraduationCap } from 'lucide-react';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function FacultyDashboard() {
  const user = useAuthStore((s) => s.user);

  const { data: stats } = useQuery({
    queryKey: ['faculty-stats'],
    queryFn: () => analyticsService.getDashboard().then((r) => r.data),
  });

  const { data: courses } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const { data: leaves } = useQuery({
    queryKey: ['faculty-leaves'],
    queryFn: () => leaveService.getAll().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const pendingLeaves = (leaves?.leaves ?? []).filter(
    (l: { status: string }) => l.status === 'under_review' || l.status === 'pending'
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Faculty Dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user?.profile?.name || user?.email}</p>
      </div>

      <HomeCalendarAnnouncements />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="My Courses" value={courses?.courses?.length ?? 0} icon={BookOpen} />
        <StatCard title="Pending Leaves" value={pendingLeaves} icon={FileText} />
        <StatCard title="Total Students" value={stats?.totalStudents ?? '—'} icon={GraduationCap} />
        <StatCard title="System Users" value={stats?.totalUsers ?? '—'} icon={ClipboardCheck} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/faculty/courses"><Button className="w-full">Manage Courses</Button></Link>
        <Link to="/faculty/registrations"><Button className="w-full" variant="outline">Registration Requests</Button></Link>
        <Link to="/faculty/attendance"><Button className="w-full" variant="outline">Mark Attendance</Button></Link>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Courses</CardTitle></CardHeader>
        <CardContent>
          {(courses?.courses ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">No courses yet. Create one under Courses.</p>
          ) : (
            <ul className="space-y-2">
              {(courses?.courses ?? []).slice(0, 5).map((c: { _id: string; courseCode: string; courseName: string }) => (
                <li key={c._id} className="flex justify-between border-b pb-2">
                  <span className="font-medium">{c.courseCode} — {c.courseName}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
