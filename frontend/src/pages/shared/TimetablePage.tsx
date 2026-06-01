import { useQuery } from '@tanstack/react-query';
import { timetableService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

type TimetableEntry = {
  day: string; startTime: string; endTime: string; classroom: string;
  course?: { courseCode: string; courseName: string };
  section: string; year: number; semester: number;
};
type TimetableBlock = {
  section: string; year: number; semester: number;
  entries: Omit<TimetableEntry, 'section' | 'year' | 'semester'>[];
};

export default function TimetablePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['timetable'],
    queryFn: () => timetableService.getAll().then((r) => r.data),
  });

  const timetables = data?.timetables ?? [];
  const entries = timetables.flatMap((t: TimetableBlock) =>
    t.entries.map((e) => ({ ...e, section: t.section, year: t.year, semester: t.semester }))
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Timetable</h1>
      <Card>
        <CardHeader><CardTitle>Weekly Schedule</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p>Loading...</p> : entries.length === 0 ? (
            <p className="text-muted-foreground">No timetable entries yet. Faculty can add schedules via the timetable API.</p>
          ) : (
            <div className="space-y-6">
              {days.map((day) => {
                const dayEntries = entries.filter((e: TimetableEntry) => e.day === day);
                if (!dayEntries.length) return null;
                return (
                  <div key={day}>
                    <h3 className="font-semibold capitalize mb-2">{day}</h3>
                    <ul className="space-y-2">
                      {dayEntries.map((e: TimetableEntry, i: number) => (
                        <li key={i} className="border rounded p-3 text-sm">
                          <span className="font-medium">{e.course?.courseCode} — {e.course?.courseName}</span>
                          <span className="text-muted-foreground"> • {e.startTime}–{e.endTime} • Room {e.classroom}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
