import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { announcementService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/lib/utils';

export default function PrincipalAnnouncementsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState('everyone');

  const { data, isLoading } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => announcementService.getAll().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('content', content);
      fd.append('audience', audience);
      return announcementService.create(fd);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setShowForm(false);
      setTitle('');
      setContent('');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Announcements</h1>
        <Button onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New Announcement'}</Button>
      </div>
      {showForm && (
        <Card>
          <CardHeader><CardTitle>Create Announcement</CardTitle></CardHeader>
          <CardContent className="space-y-4 max-w-lg">
            <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><Label>Content</Label><Input value={content} onChange={(e) => setContent(e.target.value)} /></div>
            <div>
              <Label>Audience</Label>
              <Select value={audience} onChange={(e) => setAudience(e.target.value)}>
                <option value="everyone">Everyone</option>
                <option value="students">Students</option>
                <option value="faculty">Faculty</option>
                <option value="mentors">Mentors</option>
              </Select>
            </div>
            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>Publish</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>All Announcements</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : (data?.announcements ?? []).length === 0 ? (
            <p className="text-muted-foreground">No announcements yet.</p>
          ) : (
            <div className="space-y-4">
              {(data?.announcements ?? []).map((a: { _id: string; title: string; content: string; audience: string; createdAt: string }) => (
                <div key={a._id} className="border rounded-lg p-4">
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm mt-1">{a.content}</p>
                  <p className="text-xs text-muted-foreground mt-2 capitalize">{a.audience} • {formatDate(a.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
