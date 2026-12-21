import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { adminService, courseService } from '@/services';
import { StatCard } from '@/components/dashboard/StatCard';
import { Users, Shield, BarChart3, UserCheck, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminService.getDashboard().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: coursesData } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => courseService.getAll().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: regsData } = useQuery({
    queryKey: ['admin-registrations'],
    queryFn: () => courseService.getCourseRegistrations().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ regId, status }: { regId: string; status: 'approved' | 'rejected' }) =>
      courseService.reviewRegistration(regId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-summary'] });
    },
  });

  const courses = coursesData?.courses ?? [];
  const registrations = regsData?.registrations ?? [];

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
        <StatCard title="Courses" value={data?.totalCourses ?? courses.length} icon={BookOpen} />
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

      {/* Course-wise student counts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-primary" /> Courses &amp; Enrollment ({courses.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {courses.length === 0 ? (
            <p className="px-6 py-4 text-sm text-muted-foreground">No active courses yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left">
                    <th className="px-4 py-2.5 font-semibold">Course</th>
                    <th className="px-4 py-2.5 font-semibold">Faculty</th>
                    <th className="px-4 py-2.5 font-semibold text-center">Enrolled</th>
                    <th className="px-4 py-2.5 font-semibold text-center">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {courses.map((c: {
                    _id: string; courseCode: string; courseName: string;
                    facultyId?: { name?: string }; enrolledCount?: number; pendingCount?: number;
                  }) => (
                    <tr key={c._id} className="hover:bg-accent/20">
                      <td className="px-4 py-2.5 font-medium">{c.courseCode} — {c.courseName}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{c.facultyId?.name ?? '—'}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-emerald-500">{c.enrolledCount ?? 0}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-amber-500">{c.pendingCount ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* All student registrations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-primary" /> All Course Registrations ({registrations.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {registrations.length === 0 ? (
            <p className="px-6 py-4 text-sm text-muted-foreground">No registrations yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {registrations.slice(0, 20).map((r: {
                _id: string;
                status: 'pending' | 'approved' | 'rejected';
                student?: { fullName?: string; registerNumber?: string };
                course?: { courseCode?: string; courseName?: string };
              }) => (
                <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-accent/20">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {r.student?.fullName ?? 'Student'}{' '}
                      <span className="text-xs text-muted-foreground font-mono">({r.student?.registerNumber ?? '—'})</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{r.course?.courseCode} — {r.course?.courseName}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                      {r.status}
                    </Badge>
                    {r.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          disabled={reviewMutation.isPending}
                          onClick={() => reviewMutation.mutate({ regId: r._id, status: 'approved' })}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewMutation.isPending}
                          onClick={() => reviewMutation.mutate({ regId: r._id, status: 'rejected' })}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
