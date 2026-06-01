import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { principalService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building2, Users, FileText, Shield } from 'lucide-react';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function PrincipalDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ['principal-analytics'],
    queryFn: () => principalService.getAnalytics().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Principal Dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user?.profile?.name || user?.email}</p>
      </div>
      <HomeCalendarAnnouncements />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Students" value={data?.totalStudents ?? 0} icon={Users} />
        <StatCard title="Faculty" value={data?.totalFaculty ?? 0} icon={Users} />
        <StatCard title="Departments" value={data?.departments ?? 0} icon={Building2} />
        <StatCard title="Pending Leaves" value={data?.pendingLeaves ?? 0} icon={FileText} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/principal/leaves"><Button>Leave Approvals</Button></Link>
        <Link to="/principal/announcements"><Button variant="outline">Announcements</Button></Link>
        <Link to="/principal/security"><Button variant="outline"><Shield className="h-4 w-4 mr-1" />Security Logs</Button></Link>
      </div>
      <Card>
        <CardHeader><CardTitle>Institution Summary</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm">Total users: {data?.totalUsers ?? 0} • Pending account activations: {data?.pendingUsers ?? 0}</p>
        </CardContent>
      </Card>
    </div>
  );
}
