import { useQuery } from '@tanstack/react-query';
import { mentorService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function MentorStudentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['mentor-students'],
    queryFn: () => mentorService.getStudents().then((r) => r.data),
  });

  const students = data?.students ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Assigned Students</h1>
      <Card>
        <CardHeader><CardTitle>Your Mentees</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading...</p>
          ) : students.length === 0 ? (
            <p className="text-muted-foreground">No students assigned. Admin assigns mentees under Admin → Mentor Assignments.</p>
          ) : (
            <div className="space-y-3">
              {students.map((s: {
                _id: string; fullName: string; registerNumber: string;
                year?: number; semester?: number; section?: string;
                department?: { name: string }; attendancePercentage?: number;
              }) => (
                <div key={s._id} className="border rounded-lg p-4 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-semibold">{s.fullName}</p>
                    <p className="text-sm text-muted-foreground">{s.registerNumber}</p>
                    <p className="text-sm">{s.department?.name} • Year {s.year} • Sem {s.semester} • Sec {s.section}</p>
                  </div>
                  <Badge variant="secondary">Attendance {s.attendancePercentage ?? 0}%</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
