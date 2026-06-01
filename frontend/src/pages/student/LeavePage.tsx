import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leaveService, courseService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, Textarea } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';
import { showNotificationPopup } from '@/store/toastStore';
import { LeaveRequest } from '@/types';
import { Brain, FileText } from 'lucide-react';

const defaultForm = {
  courseId: '',
  leaveType: 'medical',
  reason: '',
  fromDate: '',
  toDate: '',
  isEmergency: false,
};

export default function StudentLeavePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [document, setDocument] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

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

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!form.courseId) return Promise.reject(new Error('Please select a course'));
      if (!form.reason.trim()) return Promise.reject(new Error('Reason is required'));
      if (!form.fromDate || !form.toDate) return Promise.reject(new Error('From and to dates are required'));
      if (form.toDate < form.fromDate) return Promise.reject(new Error('To date must be on or after from date'));

      const fd = new FormData();
      fd.append('courseId', form.courseId);
      fd.append('leaveType', form.leaveType);
      fd.append('reason', form.reason.trim());
      fd.append('fromDate', form.fromDate);
      fd.append('toDate', form.toDate);
      fd.append('isEmergency', form.isEmergency ? 'true' : 'false');
      if (document) fd.append('document', document);
      return leaveService.submit(fd);
    },
    onSuccess: () => {
      setFormError(null);
      setFormSuccess('Leave submitted. Sent to your course faculty for approval.');
      showNotificationPopup(
        'Leave submitted',
        'Your leave was sent to the course faculty. After they approve, your mentor or principal can finalize it.'
      );
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      setShowForm(false);
      setForm(defaultForm);
      setDocument(null);
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Failed to submit leave');
      setFormError(message);
      if (message.toLowerCase().includes('too many requests')) {
        showNotificationPopup('Please wait', 'Too many requests — wait a moment and try again.');
      }
    },
  });

  const leaves: LeaveRequest[] = data?.leaves ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Leave Management</h1>
        <Button onClick={() => { setShowForm(!showForm); setFormError(null); setFormSuccess(null); }}>
          {showForm ? 'Cancel' : 'Apply Leave'}
        </Button>
      </div>

      {formSuccess && !showForm && (
        <p className="text-sm text-green-600 dark:text-green-400">{formSuccess}</p>
      )}

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Submit Leave Request</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label>Course</Label>
              <Select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              >
                <option value="">Select enrolled course</option>
                {enrolledCourses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.courseCode} — {c.courseName}
                    {c.section ? ` (${c.section})` : ''}
                  </option>
                ))}
              </Select>
              {enrolledCourses.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  No approved course registrations. Register for a course first.
                </p>
              )}
            </div>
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
            <div>
              <Label>From Date</Label>
              <Input type="date" value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} />
            </div>
            <div>
              <Label>To Date</Label>
              <Input
                type="date"
                value={form.toDate}
                min={form.fromDate || undefined}
                onChange={(e) => setForm({ ...form, toDate: e.target.value })}
              />
            </div>
            <div>
              <Label>Supporting Document (optional)</Label>
              <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocument(e.target.files?.[0] || null)} />
            </div>
            <div className="md:col-span-2">
              <Label>Reason</Label>
              <Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} rows={3} />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="emergency"
                checked={form.isEmergency}
                onChange={(e) => setForm({ ...form, isEmergency: e.target.checked })}
              />
              <Label htmlFor="emergency">Emergency Leave</Label>
            </div>
            <div className="md:col-span-2 space-y-2">
              {formError && <p className="text-sm text-red-500">{formError}</p>}
              <Button
                onClick={() => { setFormError(null); submitMutation.mutate(); }}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? 'Submitting...' : 'Submit for AI Review'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>My Leave Requests</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : (
            <div className="space-y-4">
              {leaves.map((leave) => (
                <div key={leave._id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span className="font-medium capitalize">{leave.leaveType}</span>
                        <Badge variant={leave.status === 'approved' ? 'success' : leave.status === 'rejected' ? 'danger' : 'warning'}>
                          {leave.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      {leave.course && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {leave.course.courseCode} — {leave.course.courseName}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">{formatDate(leave.fromDate)} - {formatDate(leave.toDate)}</p>
                      <p className="text-sm mt-2">{leave.reason}</p>
                    </div>
                  </div>
                  {(leave.aiReviewId ?? leave.aiReview) && (
                    <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Brain className="h-4 w-4" /> AI Review:{' '}
                        {(leave.aiReviewId ?? leave.aiReview)!.recommendation} (
                        {(leave.aiReviewId ?? leave.aiReview)!.confidenceScore}%)
                      </div>
                      <p className="text-xs mt-1">{(leave.aiReviewId ?? leave.aiReview)!.explanation}</p>
                    </div>
                  )}
                </div>
              ))}
              {!leaves.length && <p className="text-muted-foreground">No leave requests</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
