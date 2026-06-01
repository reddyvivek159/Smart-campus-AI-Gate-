import { useQuery } from '@tanstack/react-query';
import { principalService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';

export default function PrincipalSecurityLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['principal-security-logs'],
    queryFn: () => principalService.getSecurityLogs().then((r) => r.data),
  });

  const logs = data?.logs ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security Logs</h1>
      <Card>
        <CardHeader><CardTitle>Recent Gate Activity</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : logs.length === 0 ? (
            <p className="text-muted-foreground">No security logs recorded yet.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {logs.map((log: {
                _id: string; action: string; result: string; details?: string; createdAt: string;
                studentId?: { fullName: string; registerNumber: string };
              }) => (
                <div key={log._id} className="border-b pb-2 flex justify-between gap-2">
                  <span>
                    {log.studentId?.fullName || 'Unknown'} — {log.action} ({log.result})
                    {log.details && <span className="text-muted-foreground"> • {log.details}</span>}
                  </span>
                  <span className="text-muted-foreground shrink-0">{formatDate(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
