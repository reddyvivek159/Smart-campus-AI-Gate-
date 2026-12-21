import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leaveService, courseService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, Textarea } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/DatePicker';
import { formatDate } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';
import { showNotificationPopup } from '@/store/toastStore';
import type { LeaveRequest } from '@/types';
import { Brain, FileText, CalendarDays, Info } from 'lucide-react';
import dayjs from 'dayjs';

const today = () => dayjs().format('YYYY-MM-DD');

const defaultForm = {
  courseId:    '',
  leaveType:   'medical',
  reason:      '',
  fromDate:    '',
  toDate:      '',
  isEmergency: false,
};

export default function StudentLeavePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm]     = useState(false);
  const [form, setForm]             = useState(defaultForm);
  const [docFile, setDocFile]       = useState<File | null>(null);
  const [formError, setFormError]   = useState<string | null>(null);
  const [dateError, setDateError]   = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // ── Queries ─────────────────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: () => leaveService.getMyLeaves().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: coursesData } = useQuery({
    queryKey: ['my-enrolled-courses'],
    queryFn: () => courseService.getMyCourses().then((r) => r.data),
  });

  const enrolledCourses: { _id: string; courseCode: string; courseName: string; section?: string }[] =
    coursesData?.courses ?? [];

  // ── Date change handlers with live validation ────────────────────
  const handleFromDate = (val: string) => {
    setDateError(null);
    setForm((f) => ({ ...f, fromDate: val, toDate: '' })); // reset toDate when fromDate changes
    if (!val) return;
    if (dayjs(val).isBefore(dayjs(today()))) {
      setDateError('From date cannot be in the past. Select today or a future date.');
      showNotificationPopup('Invalid date', 'Past dates are not allowed for leave applications.');
    }
  };

  const handleToDate = (val: string) => {
    setDateError(null);
    setForm((f) => ({ ...f, toDate: val }));
    if (!val || !form.fromDate) return;
    if (dayjs(val).isBefore(dayjs(form.fromDate))) {
      setDateError('End date cannot be earlier than start date.');
    }
  };

  // ── Submit mutation ──────────────────────────────────────────────
  const submitMutation = useMutation({
    mutationFn: () => {
      // ── Validation ───────────────────────────────────────────────
      if (!form.courseId)        throw new Error('Please select a course');
      if (!form.reason.trim())   throw new Error('Reason is required');
      if (!form.fromDate)        throw new Error('From date is required');
      if (!form.toDate)          throw new Error('To date is required');

      const t    = dayjs(today()).startOf('day');
      const from = dayjs(form.fromDate).startOf('day');
      const to   = dayjs(form.toDate).startOf('day');

      if (from.isBefore(t))  throw new Error('From date cannot be in the past. Please select today or a future date.');
      if (to.isBefore(from)) throw new Error('End date cannot be earlier than start date.');

      const fd = new FormData();
      fd.append('courseId',    form.courseId);
      fd.append('leaveType',   form.leaveType);
      fd.append('reason',      form.reason.trim());
      fd.append('fromDate',    form.fromDate);
      fd.append('toDate',      form.toDate);
      fd.append('isEmergency', form.isEmergency ? 'true' : 'false');
      if (docFile) fd.append('document', docFile);
      return leaveService.submit(fd);
    },
    onSuccess: () => {
      setFormError(null);
      setDateError(null);
      setFormSuccess('Leave submitted successfully. Sent to your course faculty for approval.');
      showNotificationPopup(
        'Leave submitted',
        'Your leave was sent to the course faculty. After they approve, your mentor or principal can finalize it.'
      );
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      setShowForm(false);
      setForm(defaultForm);
      setDocFile(null);
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Failed to submit leave');
      setFormError(message);
    },
  });

  const leaves: LeaveRequest[] = data?.leaves ?? [];

  // Duration display
  const duration = (() => {
    if (!form.fromDate || !form.toDate) return null;
    const d = dayjs(form.toDate).diff(dayjs(form.fromDate), 'day') + 1;
    return d > 0 ? d : null;
  })();

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Leave Management</h1>
        <Button
          onClick={() => {
            setShowForm(!showForm);
            setFormError(null);
            setDateError(null);
            setFormSuccess(null);
            if (showForm) { setForm(defaultForm); setDocFile(null); }
          }}
          variant={showForm ? 'outline' : 'default'}
        >
          {showForm ? 'Cancel' : 'Apply Leave'}
        </Button>
      </div>

      {formSuccess && !showForm && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-sm text-emerald-500">
          <CalendarDays className="h-4 w-4 shrink-0" />
          {formSuccess}
        </div>
      )}

      {/* ── Leave Form ───────────────────────────────────────────── */}
      {showForm && (
        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-primary" />
              Submit Leave Request
            </CardTitle>
            {/* Helper notice */}
            <div className="flex items-start gap-2 rounded-lg bg-primary/8 border border-primary/15 px-3 py-2.5 mt-1">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Leave can only be applied for <strong className="text-foreground">today or future dates</strong>.
                Past dates are disabled on the calendar. After faculty approves, your mentor or principal will finalize it.
              </p>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Course */}
            <div>
              <Label>Course <span className="text-red-500">*</span></Label>
              <Select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              >
                <option value="">Select enrolled course</option>
                {enrolledCourses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.courseCode} — {c.courseName}{c.section ? ` (${c.section})` : ''}
                  </option>
                ))}
              </Select>
              {enrolledCourses.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  No approved course registrations. Register and get approved for a course first.
                </p>
              )}
            </div>

            {/* Leave Type */}
            <div>
              <Label>Leave Type</Label>
              <Select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
                <option value="medical">Medical</option>
                <option value="personal">Personal</option>
                <option value="emergency">Emergency</option>
                <option value="academic">Academic</option>
                <option value="other">Other</option>
              </Select>
            </div>

            {/* ── DATE PICKERS ──────────────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <DatePicker
                id="from-date"
                label="From Date *"
                value={form.fromDate}
                onChange={handleFromDate}
                minDate={today()}
                placeholder="Select start date"
              />

              <DatePicker
                id="to-date"
                label="To Date *"
                value={form.toDate}
                onChange={handleToDate}
                minDate={form.fromDate || today()}
                placeholder="Select end date"
                error={dateError ?? undefined}
              />
            </div>

            {/* Duration badge */}
            {duration && !dateError && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {duration} day{duration !== 1 ? 's' : ''} leave
                </span>
                <span className="text-xs text-muted-foreground">
                  {dayjs(form.fromDate).format('DD MMM')} – {dayjs(form.toDate).format('DD MMM YYYY')}
                </span>
              </div>
            )}

            {/* Document */}
            <div>
              <Label>Supporting Document <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              />
              {docFile && (
                <p className="text-xs text-muted-foreground mt-1">
                  Selected: {docFile.name}
                </p>
              )}
            </div>

            {/* Reason */}
            <div>
              <Label>Reason <span className="text-red-500">*</span></Label>
              <Textarea
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                rows={3}
                placeholder="Describe the reason for your leave..."
              />
            </div>

            {/* Emergency */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="emergency"
                checked={form.isEmergency}
                onChange={(e) => setForm({ ...form, isEmergency: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              <Label htmlFor="emergency" className="cursor-pointer">Emergency Leave</Label>
            </div>

            {/* Errors & Submit */}
            {formError && (
              <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <Button
              onClick={() => { setFormError(null); submitMutation.mutate(); }}
              disabled={submitMutation.isPending || !!dateError}
              className="w-full sm:w-auto"
            >
              {submitMutation.isPending ? 'Submitting…' : 'Submit for AI Review'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ── Leave History ────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            My Leave Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : leaves.length === 0 ? (
            <p className="text-muted-foreground text-sm">No leave requests yet.</p>
          ) : (
            <div className="space-y-3">
              {leaves.map((leave) => (
                <div key={leave._id} className="border border-border rounded-xl p-4 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold capitalize">{leave.leaveType}</span>
                        <Badge
                          variant={
                            leave.status === 'approved' ? 'success' :
                            leave.status === 'rejected' ? 'danger' : 'warning'
                          }
                        >
                          {leave.status.replace(/_/g, ' ')}
                        </Badge>
                        {leave.isEmergency && (
                          <Badge variant="danger" className="text-[10px]">Emergency</Badge>
                        )}
                      </div>
                      {leave.course && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {leave.course.courseCode} — {leave.course.courseName}
                        </p>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground text-right">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(leave.fromDate)} – {formatDate(leave.toDate)}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-foreground/80">{leave.reason}</p>

                  {/* AI Review */}
                  {(leave.aiReviewId ?? leave.aiReview) && (
                    <div className="mt-2 p-3 bg-primary/8 rounded-lg border border-primary/15">
                      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Brain className="h-4 w-4 text-primary" />
                        AI Review: {(leave.aiReviewId ?? leave.aiReview)!.recommendation}
                        <span className="text-xs text-muted-foreground font-normal">
                          ({(leave.aiReviewId ?? leave.aiReview)!.confidenceScore}% confidence)
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(leave.aiReviewId ?? leave.aiReview)!.explanation}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
