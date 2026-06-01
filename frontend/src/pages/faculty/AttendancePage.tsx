import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService, attendanceService } from '@/services';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { getApiErrorMessage } from '@/lib/apiError';
import { showNotificationPopup } from '@/store/toastStore';
import { CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type AttendanceStatus = 'present' | 'absent';

function resolveStudentId(student: { _id?: string; id?: string } | string): string {
  if (typeof student === 'string') return student;
  return student._id ?? student.id ?? '';
}

export default function FacultyAttendancePage() {
  const queryClient = useQueryClient();
  const [courseId, setCourseId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [draftMarks, setDraftMarks] = useState<Record<string, AttendanceStatus>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: courses } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions', courseId],
    queryFn: () => attendanceService.getSessions(courseId).then((r) => r.data),
    enabled: !!courseId,
  });

  const { data: summary } = useQuery({
    queryKey: ['attendance-summary', courseId],
    queryFn: () => attendanceService.getCourseSummary(courseId).then((r) => r.data),
    enabled: !!courseId,
  });

  const { data: sessionRecords } = useQuery({
    queryKey: ['session-records', sessionId],
    queryFn: () => attendanceService.getSessionRecords(sessionId).then((r) => r.data),
    enabled: !!sessionId,
  });

  const students = summary?.summary ?? [];
  const courseList = courses?.courses ?? [];
  const sessionList = sessions?.sessions ?? [];

  useEffect(() => {
    if (!courseId) {
      setSessionId('');
      return;
    }
    if (sessionList.length > 0 && !sessionList.some((s: { _id: string }) => s._id === sessionId)) {
      setSessionId(sessionList[0]._id);
    }
  }, [courseId, sessionList, sessionId]);

  useEffect(() => {
    const marks: Record<string, AttendanceStatus> = {};
    (sessionRecords?.records ?? []).forEach((r: {
      student: { _id: string } | string;
      status: string;
    }) => {
      const id = resolveStudentId(r.student);
      if (id && (r.status === 'present' || r.status === 'absent')) {
        marks[id] = r.status;
      }
    });
    setDraftMarks(marks);
    setActionError(null);
  }, [sessionId, sessionRecords]);

  const markedCount = useMemo(
    () => students.filter((row: { student: { _id: string } }) => draftMarks[resolveStudentId(row.student)]).length,
    [students, draftMarks]
  );

  const createSessionMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => attendanceService.createSession(data),
    onSuccess: (res) => {
      setActionError(null);
      const newId = res.data?.session?._id;
      if (newId) setSessionId(newId);
      queryClient.invalidateQueries({ queryKey: ['sessions', courseId] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error('No active session. Create a session first.');
      if (!students.length) throw new Error('No approved students for this course.');
      const records = students.map((row: { student: { _id: string } }) => {
        const sid = resolveStudentId(row.student);
        return {
          studentId: sid,
          status: draftMarks[sid] || 'absent',
        };
      });
      return attendanceService.markBulk(sessionId, { records, defaultStatus: 'absent' });
    },
    onSuccess: () => {
      setActionError(null);
      showNotificationPopup(
        'Attendance marked',
        'Attendance submitted successfully for this session.'
      );
      queryClient.invalidateQueries({ queryKey: ['attendance-summary', courseId] });
      queryClient.invalidateQueries({ queryKey: ['session-records', sessionId] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const setPresent = (studentId: string, checked: boolean) => {
    setDraftMarks((prev) => {
      const next = { ...prev };
      if (checked) next[studentId] = 'present';
      else if (prev[studentId] === 'present') delete next[studentId];
      return next;
    });
  };

  const setAbsent = (studentId: string, checked: boolean) => {
    setDraftMarks((prev) => {
      const next = { ...prev };
      if (checked) next[studentId] = 'absent';
      else if (prev[studentId] === 'absent') delete next[studentId];
      return next;
    });
  };

  const clearMarks = () => {
    setDraftMarks({});
    setActionError(null);
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((row: { student: { _id: string } }) => {
      next[resolveStudentId(row.student)] = 'present';
    });
    setDraftMarks(next);
  };

  const selectedCourse = courseList.find((c: { _id: string }) => c._id === courseId);
  const selectedSession = sessionList.find((s: { _id: string }) => s._id === sessionId);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mark Attendance</h1>
      {actionError && <p className="text-sm text-red-600">{actionError}</p>}

      <Card>
        <CardContent className="pt-6 flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-3 min-w-[280px] flex-1">
            <Label className="shrink-0 font-medium">Course</Label>
            <Select
              className="flex-1"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setSessionId('');
                setDraftMarks({});
              }}
            >
              <option value="">Select course</option>
              {courseList.map((c: { _id: string; courseCode: string; courseName: string }) => (
                <option key={c._id} value={c._id}>
                  {c.courseCode}-{c.courseName}
                </option>
              ))}
            </Select>
          </div>

          {courseId && sessionList.length === 0 && (
            <Button
              onClick={() => createSessionMutation.mutate({
                courseId,
                sessionDate: new Date().toISOString(),
                sessionNumber: 1,
                topic: 'Class session',
              })}
              disabled={createSessionMutation.isPending}
            >
              {createSessionMutation.isPending ? 'Creating…' : 'Start session'}
            </Button>
          )}

          {courseId && sessionList.length > 0 && (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <Label className="shrink-0 text-sm text-muted-foreground">Session</Label>
                <Select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
                  {sessionList.map((s: { _id: string; sessionNumber: number; sessionDate: string }) => (
                    <option key={s._id} value={s._id}>
                      Session {s.sessionNumber} — {new Date(s.sessionDate).toLocaleDateString()}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => createSessionMutation.mutate({
                  courseId,
                  sessionDate: new Date().toISOString(),
                  sessionNumber: sessionList.length + 1,
                  topic: 'Class session',
                })}
                disabled={createSessionMutation.isPending}
              >
                New session
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {courseId && sessionId && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {students.length === 0 ? (
              <p className="p-6 text-muted-foreground text-sm">
                No approved students yet. Approve registrations under Registrations first.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50">
                        <th className="px-4 py-3 text-left font-semibold w-16">S No.</th>
                        <th className="px-4 py-3 text-left font-semibold w-32">Reg No.</th>
                        <th className="px-4 py-3 text-left font-semibold">Student Name</th>
                        <th className="px-4 py-3 text-center font-semibold w-28">
                          <span className="inline-flex items-center gap-1 justify-center text-green-600">
                            <CheckCircle2 className="h-4 w-4" />
                            Present
                          </span>
                        </th>
                        <th className="px-4 py-3 text-center font-semibold w-28">
                          <span className="inline-flex items-center gap-1 justify-center text-red-600">
                            <XCircle className="h-4 w-4" />
                            Absent
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((row: {
                        student: { _id: string; fullName: string; registerNumber: string };
                      }, index: number) => {
                        const sid = resolveStudentId(row.student);
                        const status = draftMarks[sid];
                        return (
                          <tr
                            key={sid}
                            className={cn(
                              'border-b hover:bg-slate-50/80',
                              status && 'bg-sky-50/40'
                            )}
                          >
                            <td className="px-4 py-2.5 text-muted-foreground">{index + 1}</td>
                            <td className="px-4 py-2.5 font-mono text-xs">{row.student.registerNumber}</td>
                            <td className="px-4 py-2.5 font-medium uppercase">{row.student.fullName}</td>
                            <td className="px-4 py-2.5 text-center">
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-sky-600 cursor-pointer"
                                checked={status === 'present'}
                                onChange={(e) => setPresent(sid, e.target.checked)}
                                aria-label={`Mark ${row.student.fullName} present`}
                              />
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-red-600 cursor-pointer"
                                checked={status === 'absent'}
                                onChange={(e) => setAbsent(sid, e.target.checked)}
                                aria-label={`Mark ${row.student.fullName} absent`}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="px-4 py-3 border-t bg-slate-50 text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Showing 1 to {students.length} of {students.length} entries
                    {markedCount > 0 && ` · ${markedCount} selected`}
                  </span>
                  <Button variant="ghost" size="sm" onClick={markAllPresent}>
                    Mark all present
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 py-6 border-t">
                  <Button
                    size="lg"
                    className="min-w-[120px] bg-teal-600 hover:bg-teal-700 text-white"
                    onClick={() => submitMutation.mutate()}
                    disabled={submitMutation.isPending || students.length === 0}
                  >
                    {submitMutation.isPending ? 'Submitting…' : 'Submit'}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-w-[120px] border-amber-400 text-amber-700 hover:bg-amber-50"
                    onClick={clearMarks}
                    disabled={submitMutation.isPending}
                  >
                    Clear
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {courseId && !sessionId && sessionList.length > 0 && (
        <p className="text-sm text-muted-foreground">Select a session to mark attendance.</p>
      )}

      {selectedCourse && selectedSession && (
        <p className="text-xs text-muted-foreground text-center">
          {selectedCourse.courseCode}-{selectedCourse.courseName} · Session {selectedSession.sessionNumber}
        </p>
      )}
    </div>
  );
}
