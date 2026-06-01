import { useQuery } from '@tanstack/react-query';
import { attendanceService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAttendanceColor } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';

export default function StudentAttendancePage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['my-attendance'],
    queryFn: async () => {
      const res = await attendanceService.getMyAttendance();
      const body = res.data as { success?: boolean; message?: string };
      if (body?.success === false) {
        throw new Error(body.message || 'Failed to load attendance');
      }
      return body;
    },
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    refetchInterval: 30_000,
  });

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Attendance</h1>
      {isFetching && !isLoading && (
        <p className="text-xs text-muted-foreground">Refreshing…</p>
      )}
      {isError ? (
        <Card>
          <CardContent className="pt-6 space-y-3">
            <p className="text-sm text-red-600">{getApiErrorMessage(error)}</p>
            <button
              type="button"
              className="text-sm text-sky-600 underline"
              onClick={() => refetch()}
            >
              Try again
            </button>
          </CardContent>
        </Card>
      ) : isLoading ? <p>Loading...</p> : (
        <>
          <Card>
            <CardHeader><CardTitle>Overall</CardTitle></CardHeader>
            <CardContent>
              <div className={`inline-flex px-4 py-2 rounded-lg text-xl font-bold ${getAttendanceColor(summary?.percentage ?? 0)}`}>
                {summary?.percentage ?? 0}%
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4 text-center">
                <div><p className="text-2xl font-bold text-green-600">{summary?.present ?? 0}</p><p className="text-xs text-muted-foreground">Present</p></div>
                <div><p className="text-2xl font-bold text-red-600">{summary?.absent ?? 0}</p><p className="text-xs text-muted-foreground">Absent</p></div>
                <div><p className="text-2xl font-bold text-orange-600">{summary?.leave ?? 0}</p><p className="text-xs text-muted-foreground">Leave</p></div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Records</CardTitle></CardHeader>
            <CardContent>
              {(data?.records ?? []).length === 0 ? (
                <p className="text-muted-foreground">No attendance records yet</p>
              ) : (
                <ul className="space-y-2">
                  {(data?.records ?? []).map((r: { _id: string; status: string; session?: { sessionDate: string } }) => (
                    <li key={r._id} className="flex justify-between border-b pb-2 text-sm">
                      <span>{r.session?.sessionDate ? new Date(r.session.sessionDate).toLocaleDateString() : 'Session'}</span>
                      <span className="capitalize font-medium">{r.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
