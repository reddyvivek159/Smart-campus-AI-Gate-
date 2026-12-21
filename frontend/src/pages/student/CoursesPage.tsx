import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/lib/apiError';
import { BookOpen, Search, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  courseType?: string;
  credits: number;
  section: string;
  year: number;
  semester: number;
  department?: { name: string };
  program?: { name: string };
  facultyId?: { name: string; employeeId: string };
}

interface Registration {
  _id: string;
  status: 'pending' | 'approved' | 'rejected';
  course?: { _id: string; courseCode: string; courseName: string; courseType?: string };
  createdAt: string;
  remarks?: string;
}

export default function StudentCoursesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [successCourseId, setSuccessCourseId] = useState<string | null>(null);

  // All available active courses
  const { data: coursesData, isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses'],
    queryFn: () => courseService.getAll().then((r) => r.data),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
  });

  // Student's own registrations
  const { data: regsData, isLoading: loadingRegs } = useQuery({
    queryKey: ['my-course-registrations'],
    queryFn: () => courseService.getMyRegistrations().then((r) => r.data),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
  });

  const registerMutation = useMutation({
    mutationFn: (courseId: string) => courseService.registerForCourse(courseId),
    onSuccess: (_data, courseId) => {
      setActionError(null);
      setSuccessCourseId(courseId);
      queryClient.invalidateQueries({ queryKey: ['my-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setTimeout(() => setSuccessCourseId(null), 3000);
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const allCourses: Course[] = coursesData?.courses ?? [];
  const myRegs: Registration[] = regsData?.registrations ?? [];

  // Map courseId → effective registration (API sorts newest first).
  // Prioritize approved > pending > newest rejected so an older rejected attempt
  // never overwrites a newer approved or pending registration.
  const statusRank: Record<Registration['status'], number> = {
    approved: 3,
    pending: 2,
    rejected: 1,
  };
  const regMap = new Map<string, Registration>();
  myRegs.forEach((r) => {
    const cid = typeof r.course === 'object' ? r.course?._id : String(r.course ?? '');
    if (!cid) return;
    const prev = regMap.get(cid);
    if (!prev || statusRank[r.status] > statusRank[prev.status]) {
      regMap.set(cid, r);
    }
  });
  const effectiveRegs = Array.from(regMap.values());

  // Filter by search
  const filtered = allCourses.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.courseCode.toLowerCase().includes(q) ||
      c.courseName.toLowerCase().includes(q) ||
      c.department?.name?.toLowerCase().includes(q) ||
      c.facultyId?.name?.toLowerCase().includes(q)
    );
  });

  const approvedRegs = effectiveRegs.filter((r) => r.status === 'approved');
  const pendingRegs  = effectiveRegs.filter((r) => r.status === 'pending');

  const isLoading = loadingCourses || loadingRegs;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Courses</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Browse and register for available courses</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold">{approvedRegs.length}</p>
              <p className="text-xs text-muted-foreground">Enrolled</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <Clock className="h-8 w-8 text-amber-500 shrink-0" />
            <div>
              <p className="text-2xl font-bold">{pendingRegs.length}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-muted-foreground shrink-0" />
            <div>
              <p className="text-2xl font-bold">{allCourses.length}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {actionError && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded px-3 py-2">
          {actionError}
        </p>
      )}

      {/* My Registrations */}
      {effectiveRegs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" /> My Registrations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {effectiveRegs.map((r) => (
                <div key={r._id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-sm">
                      {r.course?.courseCode} — {r.course?.courseName}
                    </p>
                    {r.course?.courseType && (
                      <p className="text-xs text-muted-foreground">{r.course.courseType}</p>
                    )}
                    {r.remarks && r.status === 'rejected' && (
                      <p className="text-xs text-red-500 mt-0.5">Reason: {r.remarks}</p>
                    )}
                  </div>
                  <Badge
                    variant={
                      r.status === 'approved' ? 'success' :
                      r.status === 'rejected' ? 'danger' : 'warning'
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Courses */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              Available Courses ({filtered.length})
            </CardTitle>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search by code, name, faculty..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="px-6 py-6 text-muted-foreground text-sm">Loading courses...</p>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">
                {search ? `No courses matching "${search}"` : 'No courses available yet'}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border">
                {filtered.map((c) => {
                  const reg = regMap.get(c._id);
                  const isJustSaved = successCourseId === c._id;

                  return (
                    <div
                      key={c._id}
                      className={cn(
                        'flex flex-wrap items-center gap-3 px-5 py-4 transition-colors',
                        isJustSaved ? 'bg-primary/8' : 'hover:bg-accent/20',
                        reg?.status === 'approved' && 'bg-emerald-500/5'
                      )}
                    >
                      {/* Course info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-foreground">{c.courseCode}</span>
                          <span className="text-muted-foreground text-sm">—</span>
                          <span className="font-medium text-sm text-foreground">{c.courseName}</span>
                          {c.courseType && (
                            <Badge variant="secondary" className="text-[10px] px-1.5">{c.courseType}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {c.department?.name ?? '—'}
                          {c.facultyId?.name ? ` · ${c.facultyId.name}` : ''}
                          {` · Y${c.year} S${c.semester} · Sec ${c.section} · ${c.credits} cr`}
                        </p>
                      </div>

                      {/* Action */}
                      {!reg ? (
                        <Button
                          size="sm"
                          onClick={() => { setActionError(null); registerMutation.mutate(c._id); }}
                          disabled={registerMutation.isPending}
                          className="shrink-0"
                        >
                          Register
                        </Button>
                      ) : reg.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                          <CheckCircle2 className="h-4 w-4" /> Enrolled
                        </span>
                      ) : reg.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                          <Clock className="h-4 w-4" /> Pending
                        </span>
                      ) : (
                        /* rejected — can re-register */
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { setActionError(null); registerMutation.mutate(c._id); }}
                          disabled={registerMutation.isPending}
                          className="shrink-0 text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1 text-red-500" /> Re-register
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="px-5 py-3 border-t text-xs text-muted-foreground">
                Showing {filtered.length} of {allCourses.length} courses
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
