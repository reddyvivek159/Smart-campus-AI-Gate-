import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: () => adminService.getDepartments().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createDepartment(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments'] });
      setShowForm(false);
      setForm({ name: '', code: '', description: '' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Departments</h1>
        <Button onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'Add Department'}</Button>
      </div>
      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Department</CardTitle></CardHeader>
          <CardContent className="grid gap-4 max-w-md">
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Code</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
            <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <Button onClick={() => createMutation.mutate()}>Create</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>All Departments</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : (
            <ul className="space-y-2">
              {(data?.departments ?? []).map((d: { _id: string; name: string; code: string; description?: string }) => (
                <li key={d._id} className="border-b pb-2">
                  <span className="font-medium">{d.code}</span> — {d.name}
                  {d.description && <span className="text-sm text-muted-foreground"> ({d.description})</span>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
