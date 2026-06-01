import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { adminService } from '@/services';
import { StatCard } from '@/components/dashboard/StatCard';
import { Users, Shield, BarChart3, UserCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminService.getDashboard().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user?.profile?.name || user?.email}</p>
      </div>
      <HomeCalendarAnnouncements />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={data?.totalUsers ?? 0} icon={Users} />
        <StatCard title="Active Students" value={data?.totalStudents ?? 0} icon={Users} />
        <StatCard title="Faculty" value={data?.totalFaculty ?? 0} icon={Shield} />
        <StatCard title="Pending Approval" value={data?.pendingUsers ?? 0} icon={UserCheck} />
      </div>
      <Card>
        <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/admin/users" className="flex items-center gap-2 p-4 border rounded-lg hover:bg-accent">
            <Users className="h-4 w-4" /><span className="text-sm font-medium">Manage Users (Activate / Deactivate)</span>
          </Link>
          <Link to="/admin/mentor-assignments" className="flex items-center gap-2 p-4 border rounded-lg hover:bg-accent">
            <UserCheck className="h-4 w-4" /><span className="text-sm font-medium">Assign Students to Mentors</span>
          </Link>
          <Link to="/admin/departments" className="flex items-center gap-2 p-4 border rounded-lg hover:bg-accent">
            <Shield className="h-4 w-4" /><span className="text-sm font-medium">Departments</span>
          </Link>
          <Link to="/admin/audit-logs" className="flex items-center gap-2 p-4 border rounded-lg hover:bg-accent">
            <BarChart3 className="h-4 w-4" /><span className="text-sm font-medium">Audit Logs</span>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
