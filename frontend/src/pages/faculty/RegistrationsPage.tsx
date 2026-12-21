import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { courseService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';
import { UserCheck, Search } from 'lucide-react';

export default function FacultyRegistrationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['faculty-course-registrations', statusFilter],
    queryFn: () =>
      courseService.getCourseRegistrations(statusFilter ? { status: statusFilter } : undefined)
        .then((r) => r.data),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ regId, status, remarks }: { regId: string; status: string; remarks?: string }) =>
      courseService.reviewRegistration(regId, status, remarks),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['faculty-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['hod-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['principal-analytics'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const allRegs = data?.registrations ?? [];

  // Client-side search by student name/reg number
  const registrations = allRegs.filter((r: {
    student?: { fullName?: string; registerNumber?: string };
    course?: { courseCode?: string; courseName?: string };
  }) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.student?.fullName?.toLowerCase().includes(q) ||
      r.student?.registerNumber?.toLowerCase().includes(q) ||
      r.course?.courseCode?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-primary" /> Registration Requests
          </h1>
          <p className="text-muted-foreground text-sm">Approve or reject student course registrations</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search student or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-52"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-36"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All</option>
          </Select>
        </div>
      </div>

      {actionError && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded px-3 py-2">
          {actionError}
        </p>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {statusFilter === 'pending' ? 'Pending Requests' : 'Registrations'}
            {' '}({registrations.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="px-6 py-6 text-muted-foreground text-sm">Loading...</p>
          ) : registrations.length === 0 ? (
            <p className="px-6 py-6 text-muted-foreground text-sm">
              {statusFilter === 'pending'
                ? 'No pending registration requests. Students register directly from their Courses page.'
                : 'No registrations found.'}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {registrations.map((r: {
                _id: string;
                status: string;
                createdAt: string;
                remarks?: string;
                student?: { fullName: string; registerNumber: string; year?: number; section?: string };
                course?: { _id: string; courseCode: string; courseName: string };
              }) => (
                <div key={r._id} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-accent/20 transition-colors">
                  {/* Student info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">
                        {r.student?.fullName}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        ({r.student?.registerNumber})
                      </span>
                    </div>
                    <p className="text-sm text-foreground mt-0.5">
                      {r.course?.courseCode} — {r.course?.courseName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Year {r.student?.year} · Sec {r.student?.section} · Requested {formatDate(r.createdAt)}
                    </p>
                    {r.remarks && r.status === 'rejected' && (
                      <p className="text-xs text-red-500 mt-0.5">Reason: {r.remarks}</p>
                    )}
                  </div>

                  {/* Status + actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant={
                        r.status === 'approved' ? 'success' :
                        r.status === 'rejected' ? 'danger' : 'warning'
                      }
                    >
                      {r.status}
                    </Badge>

                    {r.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => reviewMutation.mutate({ regId: r._id, status: 'approved' })}
                          disabled={reviewMutation.isPending}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const reason = prompt('Rejection reason (optional):') ?? undefined;
                            reviewMutation.mutate({ regId: r._id, status: 'rejected', remarks: reason });
                          }}
                          disabled={reviewMutation.isPending}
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
