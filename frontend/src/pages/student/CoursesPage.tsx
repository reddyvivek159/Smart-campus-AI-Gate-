import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { slotService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getApiErrorMessage } from '@/lib/apiError';

export default function StudentCoursesPage() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const { data: slots } = useQuery({
    queryKey: ['open-slots'],
    queryFn: () => slotService.getAll().then((r) => r.data),
  });

  const { data: myRegs } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => slotService.getMyRegistrations().then((r) => r.data),
  });

  const registerMutation = useMutation({
    mutationFn: (slotId: string) => slotService.register(slotId),
    onSuccess: () => {
      setActionError(null);
      setActionSuccess('Registration submitted. Wait for faculty approval under Registrations.');
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['open-slots'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Registration failed')),
  });

  const now = new Date();
  const openSlots = (slots?.slots ?? []).filter((s: {
    status: string;
    registrationStartDate?: string;
    registrationEndDate?: string;
  }) => {
    if (s.status !== 'open') return false;
    if (s.registrationStartDate && new Date(s.registrationStartDate) > now) return false;
    if (s.registrationEndDate && new Date(s.registrationEndDate) < now) return false;
    return true;
  });

  const registeredSlotIds = new Set(
    (myRegs?.registrations ?? []).map((r: { slot?: { _id: string } }) => r.slot?._id)
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Courses</h1>

      {actionError && <p className="text-sm text-red-500">{actionError}</p>}
      {actionSuccess && <p className="text-sm text-green-600 dark:text-green-400">{actionSuccess}</p>}

      <Card>
        <CardHeader><CardTitle>My Registrations</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {(myRegs?.registrations ?? []).length === 0 ? (
            <p className="text-muted-foreground">No registrations yet</p>
          ) : (
            myRegs.registrations.map((r: {
              _id: string; status: string;
              slot?: { slotName: string };
              course?: { courseCode: string; courseName: string };
            }) => (
              <div key={r._id} className="flex justify-between border rounded p-3">
                <span>{r.course?.courseCode} — {r.slot?.slotName}</span>
                <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                  {r.status}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Open Slots</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {openSlots.length === 0 ? (
            <p className="text-muted-foreground">No open slots in the registration window right now.</p>
          ) : (
            openSlots.map((s: {
              _id: string; slotName: string; capacity: number; enrolled: number;
              course?: { courseCode: string; courseName: string };
            }) => {
              const already = registeredSlotIds.has(s._id);
              const full = s.enrolled >= s.capacity;
              return (
                <div key={s._id} className="flex justify-between items-center border rounded p-3">
                  <div>
                    <p className="font-medium">{s.course?.courseCode} — {s.slotName}</p>
                    <p className="text-sm text-muted-foreground">{s.enrolled}/{s.capacity} seats</p>
                  </div>
                  {already ? (
                    <Badge variant="secondary">Requested</Badge>
                  ) : full ? (
                    <Badge variant="danger">Full</Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => {
                        setActionSuccess(null);
                        registerMutation.mutate(s._id);
                      }}
                      disabled={registerMutation.isPending}
                    >
                      Register
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
