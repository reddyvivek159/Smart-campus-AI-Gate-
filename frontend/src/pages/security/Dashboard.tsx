import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { securityService } from '@/services';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut, Shield, QrCode } from 'lucide-react';
import { HomeCalendarAnnouncements } from '@/components/dashboard/HomeCalendarAnnouncements';

export default function SecurityDashboard() {
  const { data } = useQuery({
    queryKey: ['security-stats'],
    queryFn: () => securityService.getTodayStats().then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security Dashboard</h1>
      <HomeCalendarAnnouncements />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Exits Today" value={data?.exits ?? 0} icon={LogOut} />
        <StatCard title="Entries Today" value={data?.entries ?? 0} icon={LogIn} />
        <StatCard title="Active Passes" value={data?.activePasses ?? 0} icon={QrCode} />
        <StatCard title="Violations" value={data?.violations ?? 0} icon={Shield} />
      </div>
      <div className="flex gap-2">
        <Link to="/security/scanner"><Button><QrCode className="h-4 w-4 mr-2" />Open QR Scanner</Button></Link>
        <Link to="/security/logs"><Button variant="outline">View Logs</Button></Link>
      </div>
      <Card>
        <CardHeader><CardTitle>Today&apos;s Activity</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Scan student QR passes at the gate. Invalid or expired passes are logged as violations.</p>
        </CardContent>
      </Card>
    </div>
  );
}
