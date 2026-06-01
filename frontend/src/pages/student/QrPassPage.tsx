import { useQuery } from '@tanstack/react-query';
import { leaveService, qrService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate, isLeaveQrActive } from '@/lib/utils';

export default function StudentQrPassPage() {
  const { data: leaves } = useQuery({
    queryKey: ['my-leaves-approved'],
    queryFn: () => leaveService.getMyLeaves().then((r) => r.data),
    refetchInterval: 60_000,
  });

  const activePasses = (leaves?.leaves ?? []).filter(
    (l: { status: string; toDate: string }) =>
      l.status === 'approved' && isLeaveQrActive(l.toDate)
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">QR Permission Pass</h1>
      {activePasses.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-muted-foreground">
            No active QR passes. Approved leaves show here until the leave end date passes.
          </CardContent>
        </Card>
      ) : (
        activePasses.map((leave: { _id: string; leaveType: string; fromDate: string; toDate: string; reason: string }) => (
          <PassCard key={leave._id} leaveId={leave._id} leave={leave} />
        ))
      )}
    </div>
  );
}

function PassCard({ leaveId, leave }: { leaveId: string; leave: { leaveType: string; fromDate: string; toDate: string; reason: string } }) {
  const { data, refetch } = useQuery({
    queryKey: ['qr-pass', leaveId],
    queryFn: () => qrService.getPassByLeave(leaveId).then((r) => r.data),
  });

  const generate = async () => {
    await qrService.generatePass(leaveId);
    refetch();
  };

  const token = data?.qrData || data?.pass?.token;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="capitalize">{leave.leaveType} Leave</CardTitle>
        <p className="text-sm text-muted-foreground">{formatDate(leave.fromDate)} – {formatDate(leave.toDate)}</p>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {token ? (
          <div className="bg-white p-4 rounded-lg">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(token)}`}
              alt="QR Pass"
              className="w-[200px] h-[200px]"
            />
          </div>
        ) : (
          <Button onClick={generate}>Generate QR Pass</Button>
        )}
        <Badge variant="success">Approved</Badge>
        <p className="text-sm text-center text-muted-foreground">{leave.reason}</p>
      </CardContent>
    </Card>
  );
}
