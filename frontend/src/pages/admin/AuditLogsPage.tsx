import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';

export default function AdminAuditLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => adminService.getAuditLogs().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Audit Logs</h1>
      <Card>
        <CardHeader><CardTitle>Recent System Actions</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : (data?.logs ?? []).length === 0 ? (
            <p className="text-muted-foreground">No audit logs yet.</p>
          ) : (
            <div className="space-y-2 text-sm max-h-[32rem] overflow-auto">
              {(data?.logs ?? []).map((log: {
                _id: string; action: string; entityType?: string; entityId?: string; createdAt: string;
                performedBy?: string;
              }) => (
                <div key={log._id} className="border-b pb-2">
                  <p className="font-medium">{log.action}</p>
                  <p className="text-muted-foreground">
                    {log.entityType && `${log.entityType} `}
                    {log.entityId && `#${String(log.entityId).slice(-6)} `}
                    • {formatDate(log.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
