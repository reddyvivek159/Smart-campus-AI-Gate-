import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService, slotService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

const defaultForm = {
  slotName: '',
  courseId: '',
  capacity: 60,
  registrationStartDate: '',
  registrationEndDate: '',
};

export default function FacultySlotsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: courses } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const { data: slots, isLoading } = useQuery({
    queryKey: ['slots'],
    queryFn: () => slotService.getAll().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (!form.slotName.trim()) return Promise.reject(new Error('Slot name is required'));
      if (!form.courseId) return Promise.reject(new Error('Please select a course'));
      if (!form.registrationStartDate || !form.registrationEndDate) {
        return Promise.reject(new Error('Registration start and end dates are required'));
      }
      return slotService.create({
        slotName: form.slotName.trim(),
        courseId: form.courseId,
        capacity: form.capacity,
        registrationStartDate: form.registrationStartDate,
        registrationEndDate: form.registrationEndDate,
      });
    },
    onSuccess: () => {
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ['slots'] });
      setShowForm(false);
      setForm(defaultForm);
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: { message?: string } }; message?: string };
      setFormError(ax.response?.data?.message || ax.message || 'Failed to create slot');
    },
  });

  const myCourseIds = new Set((courses?.courses ?? []).map((c: { _id: string }) => c._id));
  const mySlots = (slots?.slots ?? []).filter((s: { course: { _id: string } }) =>
    myCourseIds.has(s.course?._id)
  );

  const courseList = courses?.courses ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Course Slots</h1>
        <div className="flex gap-2">
          <Link to="/faculty/registrations">
            <Button variant="outline">Registration Requests</Button>
          </Link>
          <Button onClick={() => { setShowForm(!showForm); setFormError(null); }}>
            {showForm ? 'Cancel' : 'Create Slot'}
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Slot</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Slot Name</Label>
              <Input
                value={form.slotName}
                placeholder="e.g. Morning Batch A"
                onChange={(e) => setForm({ ...form, slotName: e.target.value })}
              />
            </div>
            <div>
              <Label>Course</Label>
              <Select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              >
                <option value="">Select course</option>
                {courseList.map((c: { _id: string; courseCode: string; courseName: string }) => (
                  <option key={c._id} value={c._id}>{c.courseCode} — {c.courseName}</option>
                ))}
              </Select>
              {courseList.length === 0 && (
                <p className="text-xs text-amber-500 mt-1">
                  No courses yet —{' '}
                  <a href="/faculty/courses" className="underline">create a course first</a>.
                </p>
              )}
            </div>
            <div>
              <Label>Capacity</Label>
              <Input
                type="number"
                min={1}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: +e.target.value })}
              />
            </div>
            <div>
              <Label>Reg. Start</Label>
              <Input
                type="date"
                value={form.registrationStartDate}
                onChange={(e) => setForm({ ...form, registrationStartDate: e.target.value })}
              />
            </div>
            <div>
              <Label>Reg. End</Label>
              <Input
                type="date"
                value={form.registrationEndDate}
                min={form.registrationStartDate || undefined}
                onChange={(e) => setForm({ ...form, registrationEndDate: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-2">
              {formError && <p className="text-sm text-red-500">{formError}</p>}
              <Button
                onClick={() => { setFormError(null); createMutation.mutate(); }}
                disabled={createMutation.isPending || courseList.length === 0}
              >
                {createMutation.isPending ? 'Creating...' : 'Create Slot'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Slots ({mySlots.length})</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : mySlots.length === 0 ? (
            <p className="text-muted-foreground">No slots for your courses yet.</p>
          ) : (
            <div className="space-y-3">
              {mySlots.map((s: {
                _id: string; slotName: string; capacity: number; enrolled: number; status: string;
                course?: { courseCode: string; courseName: string };
              }) => (
                <div key={s._id} className="border rounded p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{s.slotName}</p>
                    <p className="text-sm text-muted-foreground">{s.course?.courseCode} — {s.enrolled}/{s.capacity} enrolled</p>
                  </div>
                  <Badge>{s.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
