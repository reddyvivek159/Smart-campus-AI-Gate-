import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService, authService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export default function FacultyCoursesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    courseCode: '', courseName: '', credits: 3, departmentId: '', programId: '',
    semester: 1, year: 1, section: 'A', description: '',
  });

  const { data: meta } = useQuery({
    queryKey: ['dept-prog'],
    queryFn: () => authService.getDepartmentsPrograms().then((r) => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () => {
      if (!form.departmentId || !form.programId) {
        return Promise.reject(new Error('Please select department and program'));
      }
      if (!form.courseCode.trim() || !form.courseName.trim()) {
        return Promise.reject(new Error('Course code and name are required'));
      }
      return courseService.create({
        courseCode: form.courseCode.trim(),
        courseName: form.courseName.trim(),
        credits: form.credits,
        departmentId: form.departmentId,
        programId: form.programId,
        semester: form.semester,
        year: form.year,
        section: form.section.trim(),
        description: form.description.trim() || undefined,
      });
    },
    onSuccess: () => {
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      setShowForm(false);
      setForm({
        courseCode: '', courseName: '', credits: 3, departmentId: '', programId: '',
        semester: 1, year: 1, section: 'A', description: '',
      });
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: { message?: string; errors?: { msg: string }[] } }; message?: string };
      const msgs = ax.response?.data?.errors?.map((e) => e.msg).join(', ');
      setFormError(msgs || ax.response?.data?.message || ax.message || 'Failed to create course');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => courseService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
  });

  const courses = data?.courses ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Course Management</h1>
        <Button onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'Add Course'}</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Course</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Course Code</Label><Input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} /></div>
            <div><Label>Course Name</Label><Input value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} /></div>
            <div><Label>Credits</Label><Input type="number" value={form.credits} onChange={(e) => setForm({ ...form, credits: +e.target.value })} /></div>
            <div><Label>Section</Label><Input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></div>
            <div>
              <Label>Department</Label>
              <Select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                <option value="">Select</option>
                {(meta?.departments ?? []).map((d: { _id: string; name: string }) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Program</Label>
              <Select value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })}>
                <option value="">Select</option>
                {(meta?.programs ?? []).map((p: { _id: string; name: string }) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </Select>
            </div>
            <div><Label>Year</Label><Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: +e.target.value })} /></div>
            <div><Label>Semester</Label><Input type="number" value={form.semester} onChange={(e) => setForm({ ...form, semester: +e.target.value })} /></div>
            <div className="md:col-span-2 space-y-2">
              {formError && <p className="text-sm text-red-500">{formError}</p>}
              <Button onClick={() => { setFormError(null); createMutation.mutate(); }} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Course'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>My Courses ({courses.length})</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : courses.length === 0 ? (
            <p className="text-muted-foreground">No courses. Click Add Course to create one.</p>
          ) : (
            <div className="space-y-3">
              {courses.map((c: {
                _id: string; courseCode: string; courseName: string; credits: number;
                section: string; year: number; semester: number;
                department?: { name: string }; program?: { name: string };
              }) => (
                <div key={c._id} className="flex flex-wrap items-center justify-between gap-2 border rounded-lg p-4">
                  <div>
                    <p className="font-semibold">{c.courseCode} — {c.courseName}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.department?.name} • {c.program?.name} • Y{c.year} S{c.semester} • Sec {c.section} • {c.credits} credits
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="success">Active</Badge>
                    <Button size="sm" variant="outline" onClick={() => deleteMutation.mutate(c._id)}>Deactivate</Button>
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
