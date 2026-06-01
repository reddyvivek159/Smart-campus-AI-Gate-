import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { hodService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, GraduationCap, BarChart3, FileText } from 'lucide-react';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function HodDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ['hod-analytics'],
    queryFn: () => hodService.getAnalytics().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">HOD Dashboard</h1>
        <p className="text-muted-foreground">
          {data?.department || user?.profile?.department?.name || 'Department'} — {user?.profile?.name}
        </p>
      </div>
      <HomeCalendarAnnouncements />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Students" value={data?.students ?? 0} icon={GraduationCap} />
        <StatCard title="Faculty" value={data?.faculty ?? 0} icon={Users} />
        <StatCard title="Attendance Rate" value={`${data?.attendanceRate ?? 0}%`} icon={BarChart3} />
        <StatCard title="Pending Leaves" value={data?.pendingLeaves ?? 0} icon={FileText} />
      </div>
      <Link to="/hod/analytics"><Button>View Department Analytics</Button></Link>
      <Card>
        <CardHeader><CardTitle>Department Overview</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Monitor faculty, student attendance, and department-wide leave trends from the analytics page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
