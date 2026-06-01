import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { securityService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, ScanLine } from 'lucide-react';

export default function QRScannerPage() {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [scanResult, setScanResult] = useState<{ valid: boolean; message: string; student?: { fullName: string; registerNumber: string } } | null>(null);
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['security-stats'],
    queryFn: () => securityService.getTodayStats().then((r) => r.data),
  });

  const scanMutation = useMutation({
    mutationFn: (token: string) => securityService.scanQR(token),
    onSuccess: (res) => {
      setScanResult(res.data);
      queryClient.invalidateQueries({ queryKey: ['security-stats'] });
    },
    onError: () => setScanResult({ valid: false, message: 'Scan failed' }),
  });

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: { width: 250, height: 250 } }, false);
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        scanMutation.mutate(decodedText);
        scanner.pause(true);
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  const resumeScan = () => {
    setScanResult(null);
    scannerRef.current?.resume();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><ScanLine className="h-6 w-6" /> QR Scanner</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Today Exits</p><p className="text-2xl font-bold">{stats?.exits ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Today Entries</p><p className="text-2xl font-bold">{stats?.entries ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Active Passes</p><p className="text-2xl font-bold">{stats?.activePasses ?? 0}</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Scan QR Code</CardTitle></CardHeader>
          <CardContent>
            <div id="qr-reader" className="w-full" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Scan Result</CardTitle></CardHeader>
          <CardContent>
            {scanResult ? (
              <div className="text-center space-y-4">
                {scanResult.valid ? (
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                ) : (
                  <XCircle className="h-16 w-16 text-red-500 mx-auto" />
                )}
                <Badge variant={scanResult.valid ? 'success' : 'danger'} className="text-lg px-4 py-2">
                  {scanResult.valid ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                </Badge>
                <p>{scanResult.message}</p>
                {scanResult.student && (
                  <div className="text-left border rounded p-4">
                    <p><strong>Name:</strong> {scanResult.student.fullName}</p>
                    <p><strong>Register No:</strong> {scanResult.student.registerNumber}</p>
                  </div>
                )}
                <Button onClick={resumeScan}>Scan Next</Button>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">Point camera at student QR pass</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
