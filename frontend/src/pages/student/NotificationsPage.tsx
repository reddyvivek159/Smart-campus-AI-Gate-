import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.getAll().then((r) => r.data),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.notifications ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>Mark all read</Button>
      </div>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? <p>Loading...</p> : notifications.length === 0 ? (
            <p className="text-muted-foreground">No notifications</p>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n: { _id: string; title: string; message: string; category: string; isRead: boolean; createdAt: string }) => (
                <li key={n._id} className={`border rounded p-4 ${!n.isRead ? 'bg-blue-50/50 dark:bg-blue-950/30' : ''}`}>
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium">{n.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                      <Badge variant="secondary">{n.category}</Badge>
                      {!n.isRead && (
                        <Button size="sm" variant="ghost" onClick={() => markReadMutation.mutate(n._id)}>Mark read</Button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
