import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '@/services';
import { Card, CardContent } from '@/components/ui/card';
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
  const unread = notifications.filter((n: { isRead: boolean }) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unread > 0 && <p className="text-sm text-muted-foreground">{unread} unread</p>}
        </div>
        <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()} disabled={unread === 0}>
          Mark all read
        </Button>
      </div>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? <p>Loading...</p> : notifications.length === 0 ? (
            <p className="text-muted-foreground">No notifications yet. Pop-ups appear when you receive leave updates, registrations, and more.</p>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n: {
                _id: string; title: string; message: string; category: string;
                isRead: boolean; createdAt: string;
              }) => (
                <li
                  key={n._id}
                  className={`border rounded-lg p-4 transition-colors ${!n.isRead ? 'bg-accent/50 border-primary/20' : 'border-border'}`}
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium">{n.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex flex-col gap-2 items-end shrink-0">
                      <Badge variant="secondary">{n.category}</Badge>
                      {!n.isRead && (
                        <Button size="sm" variant="ghost" onClick={() => markReadMutation.mutate(n._id)}>
                          Mark read
                        </Button>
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
