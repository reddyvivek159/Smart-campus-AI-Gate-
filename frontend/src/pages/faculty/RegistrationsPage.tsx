import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { slotService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/lib/utils';

export default function FacultyRegistrationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['faculty-registrations', statusFilter],
    queryFn: () =>
      slotService.getFacultyRegistrations(statusFilter ? { status: statusFilter } : undefined).then((r) => r.data),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, remarks }: { id: string; status: string; remarks?: string }) =>
      slotService.reviewRegistration(id, status, remarks),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['faculty-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['slots'] });
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: { message?: string } } };
      setActionError(ax.response?.data?.message || 'Action failed');
    },
  });

  const registrations = data?.registrations ?? [];
  const pendingCount = statusFilter === 'pending' ? registrations.length : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Registration Requests</h1>
          <p className="text-muted-foreground text-sm">Approve or reject student course slot requests</p>
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </Select>
      </div>

      {actionError && <p className="text-sm text-red-500">{actionError}</p>}

      <Card>
        <CardHeader>
          <CardTitle>
            {statusFilter === 'pending' ? 'Pending Requests' : 'Registrations'}
            {pendingCount !== undefined ? ` (${pendingCount})` : ''}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading...</p>
          ) : registrations.length === 0 ? (
            <p className="text-muted-foreground">
              {statusFilter === 'pending'
                ? 'No pending registration requests. Students register from Courses → Open Slots.'
                : 'No registrations found.'}
            </p>
          ) : (
            <div className="space-y-4">
              {registrations.map((r: {
                _id: string;
                status: string;
                createdAt: string;
                remarks?: string;
                student?: { fullName: string; registerNumber: string; year?: number; section?: string };
                course?: { courseCode: string; courseName: string };
                slot?: { slotName: string; enrolled: number; capacity: number };
              }) => (
                <div key={r._id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {r.student?.fullName} ({r.student?.registerNumber})
                      </p>
                      <p className="text-sm">
                        {r.course?.courseCode} — {r.course?.courseName} • Slot: {r.slot?.slotName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Year {r.student?.year} • Sec {r.student?.section} • Requested {formatDate(r.createdAt)}
                      </p>
                      {r.slot && (
                        <p className="text-xs text-muted-foreground">
                          Seats: {r.slot.enrolled}/{r.slot.capacity}
                        </p>
                      )}
                    </div>
                    <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                      {r.status}
                    </Badge>
                  </div>
                  {r.remarks && <p className="text-sm text-muted-foreground">Remarks: {r.remarks}</p>}
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => reviewMutation.mutate({ id: r._id, status: 'approved' })}
                        disabled={reviewMutation.isPending}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const reason = prompt('Rejection reason (optional):');
                          reviewMutation.mutate({ id: r._id, status: 'rejected', remarks: reason || undefined });
                        }}
                        disabled={reviewMutation.isPending}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
