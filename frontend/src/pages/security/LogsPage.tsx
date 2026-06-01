import { useQuery } from '@tanstack/react-query';
import { securityService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';

export default function SecurityLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['security-logs'],
    queryFn: () => securityService.getLogs().then((r) => r.data),
  });

  const logs = data?.logs ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security Logs</h1>
      <Card>
        <CardHeader><CardTitle>Scan & Gate History</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : logs.length === 0 ? (
            <p className="text-muted-foreground">No logs yet.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log: {
                _id: string; action: string; result: string; details?: string; createdAt: string;
                studentId?: { fullName: string; registerNumber: string };
              }) => (
                <div key={log._id} className="border rounded-lg p-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-medium">{log.studentId?.fullName || '—'} ({log.studentId?.registerNumber || '—'})</p>
                    <p className="text-sm capitalize">{log.action.replace(/_/g, ' ')}</p>
                    {log.details && <p className="text-xs text-muted-foreground">{log.details}</p>}
                  </div>
                  <div className="text-right">
                    <Badge variant={log.result === 'granted' ? 'success' : 'danger'}>{log.result}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(log.createdAt)}</p>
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
