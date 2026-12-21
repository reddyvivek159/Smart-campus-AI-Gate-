import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { leaveService, mentorService, principalService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';
import { showNotificationPopup } from '@/store/toastStore';
import type { LeaveRequest } from '@/types';
import { Brain } from 'lucide-react';
import { useState } from 'react';

type ApprovalRole = 'faculty' | 'mentor' | 'principal';

const statusForRole: Record<ApprovalRole, string[]> = {
  faculty: ['pending', 'under_review'],
  mentor: ['faculty_approved'],
  principal: ['faculty_approved'],
};

const leaveQueryKeys = [
  ['faculty-leaves'],
  ['mentor-leaves'],
  ['principal-leaves'],
  ['my-leaves'],
  ['my-leaves-approved'],
  ['mentor-report'],
  ['principal-analytics'],
  ['principal-detailed-analytics'],
  ['hod-analytics'],
] as const;

export function RoleLeaveApprovals({ role, title }: { role: ApprovalRole; title: string }) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const queryKey = [`${role}-leaves`] as const;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [...queryKey],
    queryFn: async () => {
      if (role === 'mentor') return mentorService.getLeaveRequests().then((r) => r.data);
      if (role === 'principal') return principalService.getLeaveRequests().then((r) => r.data);
      return leaveService.getAll().then((r) => r.data);
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const refreshLeaveQueries = async () => {
    // Invalidate all leave-related queries so they refetch fresh data on next visit
    await Promise.all(
      leaveQueryKeys.map((key) =>
        queryClient.invalidateQueries({ queryKey: [...key] })
      )
    );
    // Force immediate refetch for the current role's query
    await queryClient.refetchQueries({ queryKey: [...queryKey], type: 'active' });
  };

  const updateLeaveInCache = (
    leaveId: string,
    updater: (leaves: LeaveRequest[]) => LeaveRequest[]
  ) => {
    queryClient.setQueryData<{ leaves?: LeaveRequest[] }>([...queryKey], (old) => {
      if (!old?.leaves) return old;
      return { ...old, leaves: updater(old.leaves) };
    });
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => {
      if (role === 'mentor') return leaveService.mentorApprove(id);
      if (role === 'principal') return leaveService.principalApprove(id);
      return leaveService.facultyApprove(id);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: [...queryKey] });
      const previous = queryClient.getQueryData<{ leaves?: LeaveRequest[] }>([...queryKey]);

      if (role === 'mentor' || role === 'principal') {
        updateLeaveInCache(id, (leaves) => leaves.filter((l) => l._id !== id));
      } else {
        updateLeaveInCache(id, (leaves) =>
          leaves.map((l) => (l._id === id ? { ...l, status: 'faculty_approved' } : l))
        );
      }

      return { previous };
    },
    onSuccess: async () => {
      setActionError(null);
      showNotificationPopup('Leave updated', 'Leave request approved successfully.');
      await refreshLeaveQueries();
    },
    onError: (err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData([...queryKey], context.previous);
      }
      setActionError(getApiErrorMessage(err));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => leaveService.reject(id, reason),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: [...queryKey] });
      const previous = queryClient.getQueryData<{ leaves?: LeaveRequest[] }>([...queryKey]);

      if (role === 'mentor' || role === 'principal') {
        updateLeaveInCache(id, (leaves) => leaves.filter((l) => l._id !== id));
      } else {
        updateLeaveInCache(id, (leaves) =>
          leaves.map((l) => (l._id === id ? { ...l, status: 'rejected' } : l))
        );
      }

      return { previous };
    },
    onSuccess: async () => {
      setActionError(null);
      showNotificationPopup('Leave updated', 'Leave request rejected.');
      await refreshLeaveQueries();
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData([...queryKey], context.previous);
      }
      setActionError(getApiErrorMessage(err));
    },
  });

  const leaves: LeaveRequest[] = data?.leaves ?? [];
  const actionable = statusForRole[role];

  const approveLabel =
    role === 'faculty'
      ? 'Approve (send to mentor / principal)'
      : role === 'mentor'
        ? 'Mentor Approve (generates QR)'
        : 'Principal Approve (generates QR)';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      {actionError && <p className="text-sm text-red-500">{actionError}</p>}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Leave Requests</CardTitle>
          {isFetching && !isLoading && (
            <span className="text-xs text-muted-foreground">Refreshing…</span>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading...</p>
          ) : leaves.length === 0 ? (
            <p className="text-muted-foreground">No leave requests</p>
          ) : (
            <div className="space-y-4">
              {leaves.map((leave) => {
                const review = leave.aiReviewId ?? leave.aiReview;
                const canAct = actionable.includes(leave.status);
                return (
                  <div key={leave._id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          {leave.student?.fullName} ({leave.student?.registerNumber})
                        </p>
                        <p className="text-sm capitalize">
                          {leave.leaveType} • {formatDate(leave.fromDate)} – {formatDate(leave.toDate)}
                        </p>
                        {leave.course && (
                          <p className="text-sm text-muted-foreground">
                            Course: {leave.course.courseCode} — {leave.course.courseName}
                          </p>
                        )}
                        <p className="text-sm mt-1">{leave.reason}</p>
                      </div>
                      <Badge
                        variant={
                          leave.status === 'approved' ? 'success' : leave.status === 'rejected' ? 'danger' : 'warning'
                        }
                      >
                        {leave.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    {review && (
                      <div className="bg-primary/8 border border-primary/15 p-3 rounded text-sm flex gap-2">
                        <Brain className="h-4 w-4 shrink-0" />
                        <span>
                          AI: {review.recommendation} ({review.confidenceScore}%) — {review.explanation}
                        </span>
                      </div>
                    )}
                    {canAct && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => approveMutation.mutate(leave._id)}
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                        >
                          {approveMutation.isPending ? 'Approving…' : approveLabel}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                          onClick={() => {
                            const reason = prompt('Rejection reason:');
                            if (reason) rejectMutation.mutate({ id: leave._id, reason });
                          }}
                        >
                          {rejectMutation.isPending ? 'Rejecting…' : 'Reject'}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
