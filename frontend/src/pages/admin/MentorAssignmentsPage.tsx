import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/lib/apiError';

export default function AdminMentorAssignmentsPage() {
  const queryClient = useQueryClient();
  const [mentorId, setMentorId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { data: mentorsData } = useQuery({
    queryKey: ['admin-mentors'],
    queryFn: () => adminService.getMentors().then((r) => r.data),
  });

  const { data: assignmentData, isLoading } = useQuery({
    queryKey: ['mentor-assignments', mentorId],
    queryFn: () => adminService.getMentorAssignments(mentorId).then((r) => r.data),
    enabled: !!mentorId,
  });

  useEffect(() => {
    if (assignmentData?.assignedStudents) {
      setSelectedIds(assignmentData.assignedStudents.map((s: { _id: string }) => s._id));
    } else {
      setSelectedIds([]);
    }
  }, [assignmentData]);

  const saveMutation = useMutation({
    mutationFn: () => adminService.updateMentorAssignments(mentorId, selectedIds),
    onSuccess: (res) => {
      setMessage({ type: 'ok', text: res.data.message || 'Assignments saved' });
      queryClient.invalidateQueries({ queryKey: ['mentor-assignments', mentorId] });
      queryClient.invalidateQueries({ queryKey: ['admin-mentors'] });
      // Invalidate mentor-side caches so mentor dashboard reflects new students immediately
      queryClient.invalidateQueries({ queryKey: ['mentor-students'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-report'] });
    },
    onError: (err) => setMessage({ type: 'err', text: getApiErrorMessage(err) }),
  });

  const mentors = mentorsData?.mentors ?? [];
  const available = (assignmentData?.availableStudents ?? []).filter((s: {
    fullName: string; registerNumber: string;
  }) => {
    const q = studentSearch.toLowerCase();
    if (!q) return true;
    return s.fullName.toLowerCase().includes(q) || s.registerNumber.toLowerCase().includes(q);
  });

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const assignedList = [
    ...(assignmentData?.assignedStudents ?? []),
    ...available,
  ].filter((s: { _id: string }, i: number, arr: { _id: string }[]) =>
    arr.findIndex((x) => x._id === s._id) === i
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mentor — Student Assignments</h1>
        <p className="text-muted-foreground text-sm">
          Assign students to a mentor so they appear under My Students and mentor can approve leaves.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Select Mentor</CardTitle></CardHeader>
        <CardContent className="space-y-4 max-w-lg">
          <div>
            <Label>Mentor</Label>
            <Select value={mentorId} onChange={(e) => { setMentorId(e.target.value); setMessage(null); }}>
              <option value="">Choose mentor</option>
              {mentors.map((m: {
                _id: string; name: string; employeeId: string;
                department?: { name: string }; assignedCount: number;
              }) => (
                <option key={m._id} value={m._id}>
                  {m.name} — {m.department?.name} — {m.assignedCount} students
                </option>
              ))}
            </Select>
          </div>
          {mentors.length === 0 && (
            <p className="text-sm text-muted-foreground">No mentors found. Register staff as mentor and activate the account first.</p>
          )}
        </CardContent>
      </Card>

      {mentorId && (
        <Card>
          <CardHeader>
            <CardTitle>
              Students — {assignmentData?.mentor?.name}
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({assignmentData?.mentor?.department?.name})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <p>Loading...</p>
            ) : (
              <>
                <Input
                  placeholder="Search by name or register number..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="max-w-md"
                />
                <p className="text-sm text-muted-foreground">
                  Check students to assign to this mentor (same department only). {selectedIds.length} selected.
                </p>
                <div className="border rounded-lg max-h-96 overflow-y-auto divide-y">
                  {assignedList.length === 0 ? (
                    <p className="p-4 text-muted-foreground text-sm">No students in this department.</p>
                  ) : (
                    assignedList
                      .filter((s: { fullName: string; registerNumber: string }) => {
                        const q = studentSearch.toLowerCase();
                        if (!q) return true;
                        return (
                          s.fullName.toLowerCase().includes(q) ||
                          s.registerNumber.toLowerCase().includes(q)
                        );
                      })
                      .map((s: {
                        _id: string; fullName: string; registerNumber: string;
                        year?: number; section?: string; program?: { name: string };
                      }) => (
                        <label
                          key={s._id}
                          className="flex items-center gap-3 p-3 hover:bg-accent cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s._id)}
                            onChange={() => toggleStudent(s._id)}
                          />
                          <div>
                            <p className="font-medium">{s.fullName}</p>
                            <p className="text-xs text-muted-foreground">
                              {s.registerNumber} • Y{s.year} • Sec {s.section} • {s.program?.name}
                            </p>
                          </div>
                        </label>
                      ))
                  )}
                </div>
                {message && (
                  <p className={message.type === 'ok' ? 'text-sm text-teal-400' : 'text-sm text-red-400'}>
                    {message.text}
                  </p>
                )}
                <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? 'Saving...' : 'Save Assignments'}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
