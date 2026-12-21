import { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService, attendanceService } from '@/services';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { getApiErrorMessage } from '@/lib/apiError';
import { showNotificationPopup } from '@/store/toastStore';
import { CheckCircle2, XCircle, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import {
  LastAttendancePanel,
  type AttendanceActivity,
} from '@/components/attendance/LastAttendancePanel';
import { getSocket } from '@/lib/socket';

type AttendanceStatus = 'present' | 'absent';

function resolveStudentId(student: { _id?: string; id?: string } | string): string {
  if (typeof student === 'string') return student;
  return student._id ?? student.id ?? '';
}

export default function FacultyAttendancePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [courseId, setCourseId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [draftMarks, setDraftMarks] = useState<Record<string, AttendanceStatus>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const justSavedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Queries ────────────────────────────────────────────
  const { data: courses } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions', courseId],
    queryFn: () => attendanceService.getSessions(courseId).then((r) => r.data),
    enabled: !!courseId,
    staleTime: 0,
  });

  const { data: summary } = useQuery({
    queryKey: ['attendance-summary', courseId],
    queryFn: () => attendanceService.getCourseSummary(courseId).then((r) => r.data),
    enabled: !!courseId,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: sessionRecords } = useQuery({
    queryKey: ['session-records', sessionId],
    queryFn: () => attendanceService.getSessionRecords(sessionId).then((r) => r.data),
    enabled: !!sessionId,
    staleTime: 0,
  });

  const { data: activityData, refetch: refetchActivity } = useQuery({
    queryKey: ['today-activity'],
    queryFn: () => attendanceService.getTodayActivity().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const activity: AttendanceActivity[] = activityData?.activity ?? [];
  const facultyName: string = activityData?.facultyName
    ?? user?.profile?.name
    ?? user?.profile?.fullName
    ?? '';

  const students = summary?.summary ?? [];
  const courseList = courses?.courses ?? [];
  const sessionList = sessions?.sessions ?? [];

  // ── Auto-select first session only when course changes and no session is selected yet ──
  useEffect(() => {
    if (!courseId) { setSessionId(''); return; }
    if (!sessionId && sessionList.length > 0) {
      setSessionId(sessionList[0]._id);
    }
  }, [courseId, sessionList, sessionId]);

  const nextSessionNumber = useMemo(() => {
    const maxNum = sessionList.reduce(
      (max: number, s: { sessionNumber?: number }) => Math.max(max, s.sessionNumber ?? 0),
      0
    );
    return maxNum + 1;
  }, [sessionList]);

  // ── Load existing records when session changes ─────────
  useEffect(() => {
    const marks: Record<string, AttendanceStatus> = {};
    (sessionRecords?.records ?? []).forEach((r: {
      student: { _id: string } | string; status: string;
    }) => {
      const id = resolveStudentId(r.student);
      if (id && (r.status === 'present' || r.status === 'absent')) marks[id] = r.status;
    });
    setDraftMarks(marks);
    setActionError(null);
  }, [sessionId, sessionRecords]);

  // ── Socket — real-time panel update ───────────────────
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = () => {
      refetchActivity();
    };
    socket.on('attendanceMarked', handler);
    return () => { socket.off('attendanceMarked', handler); };
  }, [refetchActivity]);

  // ── Mutations ─────────────────────────────────────────
  const createSessionMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => attendanceService.createSession(data),
    onSuccess: (res) => {
      setActionError(null);
      const newSession = res.data?.session;
      if (newSession?._id) {
        // Optimistically insert the new session into the query cache BEFORE selecting it
        // so the selector stays locked on the newly created session (prevents saving to an old session)
        queryClient.setQueryData(['sessions', courseId], (old: { success?: boolean; sessions?: Record<string, unknown>[] } | undefined) => {
          const prev = old?.sessions ?? [];
          if (prev.some((s) => s._id === newSession._id)) return old;
          return { ...old, success: true, sessions: [newSession, ...prev] };
        });
        setDraftMarks({});
        setSessionId(newSession._id);
      }
      queryClient.invalidateQueries({ queryKey: ['sessions', courseId] });
      refetchActivity();
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error('No active session. Create a session first.');
      if (!students.length) throw new Error('No approved students for this course.');
      const records = students.map((row: { student: { _id: string } }) => {
        const sid = resolveStudentId(row.student);
        return { studentId: sid, status: draftMarks[sid] || 'absent' };
      });
      return attendanceService.markBulk(sessionId, { records, defaultStatus: 'absent' });
    },
    onSuccess: (res) => {
      const body = res?.data as {
        success?: boolean;
        count?: number;
        presentCount?: number;
        absentCount?: number;
        message?: string;
      };
      if (!body?.success || (body.count ?? 0) === 0) {
        setActionError(body?.message || 'Attendance was not saved. Please try again.');
        return;
      }

      setActionError(null);

      // Flash the panel green for 4 seconds only after DB confirms save
      setJustSaved(true);
      if (justSavedTimer.current) clearTimeout(justSavedTimer.current);
      justSavedTimer.current = setTimeout(() => setJustSaved(false), 4000);

      const p = body.presentCount ?? 0;
      const a = body.absentCount ?? 0;
      showNotificationPopup(
        'Attendance saved',
        `Saved ${body.count} student${body.count === 1 ? '' : 's'} (${p} present, ${a} absent).`
      );

      // Refetch activity panel immediately
      refetchActivity();

      // Invalidate all related caches
      queryClient.invalidateQueries({ queryKey: ['attendance-summary', courseId] });
      queryClient.invalidateQueries({ queryKey: ['session-records', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessions', courseId] });
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['hod-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['principal-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['principal-detailed-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-report'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-students'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  // ── Helpers ───────────────────────────────────────────
  const { markedCount, presentCount, absentCount } = useMemo(() => {
    let marked = 0;
    let present = 0;
    let absent = 0;
    students.forEach((row: { student: { _id: string } }) => {
      const st = draftMarks[resolveStudentId(row.student)];
      if (st === 'present') { marked++; present++; }
      else if (st === 'absent') { marked++; absent++; }
    });
    return { markedCount: marked, presentCount: present, absentCount: absent };
  }, [students, draftMarks]);

  const setPresent = (sid: string, checked: boolean) =>
    setDraftMarks((p) => { const n = { ...p }; if (checked) n[sid] = 'present'; else if (p[sid] === 'present') delete n[sid]; return n; });

  const setAbsent = (sid: string, checked: boolean) =>
    setDraftMarks((p) => { const n = { ...p }; if (checked) n[sid] = 'absent'; else if (p[sid] === 'absent') delete n[sid]; return n; });

  const clearMarks = () => { setDraftMarks({}); setActionError(null); };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((row: { student: { _id: string } }) => {
      next[resolveStudentId(row.student)] = 'present';
    });
    setDraftMarks(next);
  };

  const selectedCourse = courseList.find((c: { _id: string }) => c._id === courseId);
  const selectedSession = sessionList.find((s: { _id: string }) => s._id === sessionId);

  // ── How many sessions today for selected course ────────
  const todaySessionsForCourse = sessionList.filter((s: { sessionDate: string }) => {
    const d = new Date(s.sessionDate);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });

  // ── Render ─────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mark Attendance</h1>

      {/* Two-column layout: main + side panel */}
      <div className="flex flex-col xl:flex-row gap-5 items-start">

        {/* ── LEFT: Main attendance area ──────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">
          {actionError && (
            <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              {actionError}
            </p>
          )}

          {/* Course + session controls */}
          <Card>
            <CardContent className="pt-5 flex flex-wrap items-end gap-4">
              {/* Course picker */}
              <div className="flex items-center gap-3 min-w-[260px] flex-1">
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
                      {c.courseCode} — {c.courseName}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Session controls */}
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
                  {createSessionMutation.isPending ? 'Creating…' : 'Start Session'}
                </Button>
              )}

              {courseId && sessionList.length > 0 && (
                <>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Label className="shrink-0 text-sm text-muted-foreground">Session</Label>
                    <Select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
                      {sessionList.map((s: {
                        _id: string; sessionNumber: number; sessionDate: string;
                      }) => (
                        <option key={s._id} value={s._id}>
                          Session {s.sessionNumber} —{' '}
                          {new Date(s.sessionDate).toLocaleDateString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric',
                          })}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {/* New session button — unlimited, no daily cap */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5"
                    onClick={() => createSessionMutation.mutate({
                      courseId,
                      sessionDate: new Date().toISOString(),
                      sessionNumber: nextSessionNumber,
                      topic: 'Class session',
                    })}
                    disabled={createSessionMutation.isPending}
                  >
                    <Plus className="h-4 w-4" />
                    {createSessionMutation.isPending ? 'Creating…' : 'New Session'}
                  </Button>
                </>
              )}
            </CardContent>

            {/* Today session count hint */}
            {courseId && todaySessionsForCourse.length > 0 && (
              <div className="px-5 pb-4">
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-primary">{todaySessionsForCourse.length}</span>{' '}
                  session{todaySessionsForCourse.length !== 1 ? 's' : ''} marked today for this course.
                  You can add more — labs, seminars, remedial sessions are all supported.
                </p>
              </div>
            )}
          </Card>

          {/* Student table */}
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
                          <tr className="border-b bg-muted/60">
                            <th className="px-4 py-3 text-left font-semibold w-14">S No.</th>
                            <th className="px-4 py-3 text-left font-semibold w-32">Reg No.</th>
                            <th className="px-4 py-3 text-left font-semibold">Student Name</th>
                            <th className="px-4 py-3 text-center font-semibold w-24">
                              <span className="inline-flex items-center gap-1 text-emerald-500">
                                <CheckCircle2 className="h-4 w-4" /> Present
                              </span>
                            </th>
                            <th className="px-4 py-3 text-center font-semibold w-24">
                              <span className="inline-flex items-center gap-1 text-red-500">
                                <XCircle className="h-4 w-4" /> Absent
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
                                  'border-b transition-colors hover:bg-accent/30',
                                  status === 'present' && 'bg-emerald-500/5',
                                  status === 'absent' && 'bg-red-500/5',
                                )}
                              >
                                <td className="px-4 py-2.5 text-muted-foreground">{index + 1}</td>
                                <td className="px-4 py-2.5 font-mono text-xs">{row.student.registerNumber}</td>
                                <td className="px-4 py-2.5 font-medium uppercase">{row.student.fullName}</td>
                                <td className="px-4 py-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-emerald-500 cursor-pointer"
                                    checked={status === 'present'}
                                    onChange={(e) => setPresent(sid, e.target.checked)}
                                    aria-label={`Mark ${row.student.fullName} present`}
                                  />
                                </td>
                                <td className="px-4 py-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-red-500 cursor-pointer"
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

                    {/* Footer bar */}
                    <div className="px-4 py-3 border-t bg-muted/40 text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {students.length} students
                        {markedCount > 0 && (
                          <> · <span className="text-emerald-500 font-medium">{presentCount} present</span> · <span className="text-red-500 font-medium">{absentCount} absent</span></>
                        )}
                        {selectedCourse && selectedSession && (
                          <> · {selectedCourse.courseCode} · Session {selectedSession.sessionNumber}</>
                        )}
                      </span>
                      <Button variant="ghost" size="sm" onClick={markAllPresent}>
                        Mark all present
                      </Button>
                    </div>

                    {/* Submit row */}
                    <div className="flex flex-wrap items-center justify-center gap-4 py-5 border-t">
                      <Button
                        size="lg"
                        className="min-w-[140px]"
                        onClick={() => submitMutation.mutate()}
                        disabled={submitMutation.isPending || students.length === 0}
                      >
                        {submitMutation.isPending ? 'Saving…' : 'Save Attendance'}
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        className="min-w-[100px]"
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
        </div>

        {/* ── RIGHT: Last Attendance Activity panel ────────── */}
        <div className="w-full xl:w-72 shrink-0">
          <LastAttendancePanel
            activity={activity}
            facultyName={facultyName}
            justSaved={justSaved}
          />
        </div>
      </div>
    </div>
  );
}
