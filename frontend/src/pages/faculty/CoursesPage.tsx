import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { courseService, authService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { getApiErrorMessage } from '@/lib/apiError';
import { PlusCircle, BookOpen, Users, Eye } from 'lucide-react';

const COURSE_TYPES       = ['Contact Course', 'Lab', 'Seminar', 'Project', 'Elective', 'Mentor Meeting', 'Other'];
const SUBJECT_CATEGORIES = ['Theory', 'Practical', 'Theory + Practical', 'Seminar', 'Project'];
const COURSE_CATEGORIES  = ['Core', 'Elective', 'Open Elective', 'Professional Elective', 'Audit'];

const defaultForm = {
  courseCode:      '',
  courseName:      '',
  courseType:      'Contact Course',
  subjectCategory: '',
  courseCategory:  '',
  credits:         3,
  departmentId:    '',
  programId:       '',
  semester:        1,
  year:            1,
  section:         'A',
  description:     '',
};

export default function FacultyCoursesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState(defaultForm);
  const [formError, setFormError] = useState<string | null>(null);

  const set = (key: keyof typeof defaultForm, val: string | number) =>
    setForm((f) => ({ ...f, [key]: val }));

  const { data: meta } = useQuery({
    queryKey: ['dept-prog'],
    queryFn: () => authService.getDepartmentsPrograms().then((r) => r.data),
  });

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const courses = coursesData?.courses ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!form.courseCode.trim()) throw new Error('Course Code is required');
      if (!form.courseName.trim()) throw new Error('Course Name is required');
      if (!form.departmentId)      throw new Error('Please select a Department');
      if (!form.programId)         throw new Error('Please select a Program');

      return courseService.create({
        courseCode:      form.courseCode.trim().toUpperCase(),
        courseName:      form.courseName.trim(),
        courseType:      form.courseType,
        subjectCategory: form.subjectCategory || undefined,
        courseCategory:  form.courseCategory  || undefined,
        credits:         form.credits,
        departmentId:    form.departmentId,
        programId:       form.programId,
        semester:        form.semester,
        year:            form.year,
        section:         form.section.trim(),
        description:     form.description.trim() || undefined,
      });
    },
    onSuccess: () => {
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
      setShowForm(false);
      setForm(defaultForm);
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: { message?: string; errors?: { msg: string }[] } }; message?: string };
      const msgs = ax.response?.data?.errors?.map((e: { msg: string }) => e.msg).join(', ');
      setFormError(msgs || ax.response?.data?.message || (err as Error).message || 'Failed to create course');
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => courseService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
    },
  });

  return (
    <div className="space-y-6">

      {/* ── Header ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Course Management</h1>
          <p className="text-sm text-muted-foreground">
            Create a course — students can register directly from their Courses page
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/faculty/registrations">
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4 mr-1.5" /> Registration Requests
            </Button>
          </Link>
          <Button size="sm" onClick={() => { setShowForm(!showForm); setFormError(null); }}>
            <PlusCircle className="h-4 w-4 mr-1.5" />
            {showForm ? 'Cancel' : 'Create Course'}
          </Button>
        </div>
      </div>

      {/* ── Create Course Form ─────────────────────────────────────── */}
      {showForm && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" /> Create Course
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">

            {/* Row 1: Course Code + Course Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FF label="Course Code" required>
                <Input
                  placeholder="e.g. CS1234"
                  value={form.courseCode}
                  onChange={(e) => set('courseCode', e.target.value.toUpperCase())}
                />
              </FF>
              <FF label="Course Name" required>
                <Input
                  placeholder="e.g. Data Structures"
                  value={form.courseName}
                  onChange={(e) => set('courseName', e.target.value)}
                />
              </FF>
            </div>

            {/* Row 2: Type + Subject Category + Course Category */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FF label="Type">
                <Select value={form.courseType} onChange={(e) => set('courseType', e.target.value)}>
                  {COURSE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </FF>
              <FF label="Subject Category">
                <Select value={form.subjectCategory} onChange={(e) => set('subjectCategory', e.target.value)}>
                  <option value="">Select</option>
                  {SUBJECT_CATEGORIES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </FF>
              <FF label="Course Category">
                <Select value={form.courseCategory} onChange={(e) => set('courseCategory', e.target.value)}>
                  <option value="">Select</option>
                  {COURSE_CATEGORIES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </FF>
            </div>

            {/* Row 3: Department + Program + Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FF label="Department" required>
                <Select value={form.departmentId} onChange={(e) => set('departmentId', e.target.value)}>
                  <option value="">Select</option>
                  {(meta?.departments ?? []).map((d: { _id: string; name: string }) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </Select>
              </FF>
              <FF label="Program" required>
                <Select value={form.programId} onChange={(e) => set('programId', e.target.value)}>
                  <option value="">Select</option>
                  {(meta?.programs ?? []).map((p: { _id: string; name: string }) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </Select>
              </FF>
              <FF label="Section">
                <Input placeholder="A" value={form.section} onChange={(e) => set('section', e.target.value)} />
              </FF>
            </div>

            {/* Row 4: Year + Semester + Credits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FF label="Year">
                <Input type="number" min={1} max={5}   value={form.year}     onChange={(e) => set('year',     +e.target.value)} />
              </FF>
              <FF label="Semester">
                <Input type="number" min={1} max={12}  value={form.semester} onChange={(e) => set('semester', +e.target.value)} />
              </FF>
              <FF label="Credits">
                <Input type="number" min={1} max={10}  value={form.credits}  onChange={(e) => set('credits',  +e.target.value)} />
              </FF>
            </div>

            {/* Actions */}
            {formError && (
              <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded px-3 py-2">
                {formError}
              </p>
            )}
            <div className="flex gap-3 pt-1">
              <Button
                onClick={() => { setFormError(null); createMutation.mutate(); }}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'Saving…' : 'Save'}
              </Button>
              <Button variant="outline" onClick={() => { setForm(defaultForm); setFormError(null); }}>
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Course List ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              My Courses ({courses.length})
            </CardTitle>
            <Link to="/faculty/registrations">
              <Button variant="ghost" size="sm" className="text-xs">
                <Eye className="h-3.5 w-3.5 mr-1" /> View Registrations
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="px-6 py-4 text-muted-foreground text-sm">Loading…</p>
          ) : courses.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No courses yet.</p>
              <Button size="sm" className="mt-3" onClick={() => setShowForm(true)}>
                Create your first course
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {courses.map((c: {
                _id: string; courseCode: string; courseName: string; credits: number;
                section: string; year: number; semester: number; courseType?: string;
                department?: { name: string }; program?: { name: string };
              }) => (
                <div key={c._id} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-accent/20 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-foreground">{c.courseCode}</span>
                      <span className="text-muted-foreground">—</span>
                      <span className="font-medium text-foreground">{c.courseName}</span>
                      {c.courseType && (
                        <Badge variant="secondary" className="text-[10px] px-1.5">{c.courseType}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.department?.name ?? '—'} · {c.program?.name ?? '—'}
                      {` · Y${c.year} S${c.semester} · Sec ${c.section} · ${c.credits} cr`}
                    </p>
                  </div>
                  <Link to="/faculty/registrations" className="text-xs text-primary hover:underline">
                    Registrations →
                  </Link>
                  <Badge variant="success">Active</Badge>
                  <Button
                    size="sm" variant="outline" className="text-xs"
                    onClick={() => deactivateMutation.mutate(c._id)}
                    disabled={deactivateMutation.isPending}
                  >
                    Deactivate
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** Compact form-field wrapper */
function FF({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
