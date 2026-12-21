import { useQuery } from '@tanstack/react-query';
import { principalService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Users, Building2, FileText, ClipboardCheck, TrendingUp, BarChart3 } from 'lucide-react';

export default function PrincipalAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['principal-detailed-analytics'],
    queryFn: () => principalService.getDetailedAnalytics().then((r) => r.data),
    staleTime: 60_000,
  });

  const overview = data?.overview ?? {};
  const leaves = data?.leaves ?? {};
  const departments: { name: string; code: string; students: number; faculty: number }[] =
    data?.departments ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" /> Institution Analytics
        </h1>
        <p className="text-muted-foreground text-sm">Detailed metrics across all departments and roles</p>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading analytics...</p>
      ) : (
        <>
          {/* Overview stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatCard title="Total Users" value={overview.totalUsers ?? 0} icon={Users} />
            <StatCard title="Active Students" value={overview.totalStudents ?? 0} icon={Users} />
            <StatCard title="Active Faculty" value={overview.totalFaculty ?? 0} icon={Users} />
            <StatCard title="Departments" value={overview.departments ?? 0} icon={Building2} />
            <StatCard title="Attendance %" value={`${overview.overallAttendancePct ?? 0}%`} icon={ClipboardCheck} />
            <StatCard title="Leaves (30 days)" value={overview.recentLeaves ?? 0} icon={TrendingUp} />
          </div>

          {/* Leave breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>Leave Status Breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Pending / Under Review</span>
                  <Badge variant="warning">{leaves.pending ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Approved</span>
                  <Badge variant="success">{leaves.approved ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Rejected</span>
                  <Badge variant="danger">{leaves.rejected ?? 0}</Badge>
                </div>
                {(leaves.byType ?? []).length > 0 && (
                  <>
                    <div className="border-t pt-3 mt-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Type</p>
                      {(leaves.byType ?? []).map((t: { _id: string; count: number }) => (
                        <div key={t._id} className="flex items-center justify-between py-1">
                          <span className="text-sm capitalize">{t._id}</span>
                          <span className="text-sm font-medium">{t.count}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Department breakdown */}
            <Card>
              <CardHeader><CardTitle>Department Overview</CardTitle></CardHeader>
              <CardContent>
                {departments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No departments found</p>
                ) : (
                  <div className="space-y-3">
                    {departments.map((dept) => (
                      <div key={dept.code} className="flex items-center justify-between border-b pb-2 last:border-0">
                        <div>
                          <p className="font-medium text-sm">{dept.name}</p>
                          <p className="text-xs text-muted-foreground">{dept.code}</p>
                        </div>
                        <div className="flex gap-3 text-sm text-right">
                          <div>
                            <p className="font-semibold">{dept.students}</p>
                            <p className="text-xs text-muted-foreground">Students</p>
                          </div>
                          <div>
                            <p className="font-semibold">{dept.faculty}</p>
                            <p className="text-xs text-muted-foreground">Faculty</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
