import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { securityService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, ScanLine, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScanResult {
  valid: boolean;
  alreadyScanned?: boolean;
  message: string;
  student?: { fullName: string; registerNumber: string };
}

export default function QRScannerPage() {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['security-stats'],
    queryFn: () => securityService.getTodayStats().then((r) => r.data),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
  });

  const scanMutation = useMutation({
    mutationFn: (token: string) => securityService.scanQR(token),
    onSuccess: (res) => {
      setScanResult(res.data);
      // Immediately update counters — but only if it was a fresh entry (not duplicate)
      if (!res.data.alreadyScanned) {
        queryClient.invalidateQueries({ queryKey: ['security-stats'] });
        queryClient.refetchQueries({ queryKey: ['security-stats'] });
      }
    },
    onError: () => setScanResult({ valid: false, message: 'Scan failed' }),
  });

  const initScanner = useCallback(() => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {});
      scannerRef.current = null;
    }
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    scannerRef.current = scanner;
    scanner.render(
      (decodedText) => {
        scanMutation.mutate(decodedText);
        scanner.pause(true);
      },
      () => {}
    );
  }, []);

  useEffect(() => {
    initScanner();
    return () => { scannerRef.current?.clear().catch(() => {}); };
  }, [initScanner]);

  const resumeScan = () => {
    setScanResult(null);
    initScanner();
  };

  // Determine result type
  const resultType: 'granted' | 'denied' | 'duplicate' | null =
    scanResult === null        ? null :
    scanResult.alreadyScanned  ? 'duplicate' :
    scanResult.valid           ? 'granted' : 'denied';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ScanLine className="h-6 w-6" /> QR Scanner
      </h1>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Today Exits</p>
            <p className="text-2xl font-bold">{stats?.exits ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Today Entries</p>
            <p className="text-2xl font-bold">{stats?.entries ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active Passes</p>
            <p className="text-2xl font-bold">{stats?.activePasses ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner */}
        <Card>
          <CardHeader><CardTitle>Scan QR Code</CardTitle></CardHeader>
          <CardContent>
            <div id="qr-reader" className="w-full" />
          </CardContent>
        </Card>

        {/* Result panel */}
        <Card className={cn(
          'transition-all duration-300',
          resultType === 'granted'   && 'border-primary/40 shadow-md shadow-primary/10',
          resultType === 'denied'    && 'border-red-500/40 shadow-md shadow-red-500/10',
          resultType === 'duplicate' && 'border-amber-500/40 shadow-md shadow-amber-500/10',
        )}>
          <CardHeader><CardTitle>Scan Result</CardTitle></CardHeader>
          <CardContent>
            {scanResult ? (
              <div className="text-center space-y-4">

                {/* Icon */}
                {resultType === 'granted' && (
                  <CheckCircle className="h-16 w-16 text-primary mx-auto" />
                )}
                {resultType === 'denied' && (
                  <XCircle className="h-16 w-16 text-red-500 mx-auto" />
                )}
                {resultType === 'duplicate' && (
                  <AlertTriangle className="h-16 w-16 text-amber-500 mx-auto" />
                )}

                {/* Status badge */}
                <Badge
                  className={cn(
                    'text-base px-4 py-1.5',
                    resultType === 'granted'   && 'bg-primary text-primary-foreground',
                    resultType === 'denied'    && 'bg-red-600 text-white',
                    resultType === 'duplicate' && 'bg-amber-500 text-white',
                  )}
                >
                  {resultType === 'granted'   && '✓ ACCESS GRANTED'}
                  {resultType === 'denied'    && '✗ ACCESS DENIED'}
                  {resultType === 'duplicate' && '⚠ ALREADY SCANNED'}
                </Badge>

                {/* Message */}
                <p className={cn(
                  'text-sm font-medium',
                  resultType === 'granted'   && 'text-primary',
                  resultType === 'denied'    && 'text-red-500',
                  resultType === 'duplicate' && 'text-amber-500',
                )}>
                  {scanResult.message}
                </p>

                {/* Student info */}
                {scanResult.student && (
                  <div className={cn(
                    'text-left border rounded-lg p-4 space-y-1',
                    resultType === 'duplicate' && 'border-amber-500/30 bg-amber-500/5'
                  )}>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Name: </span>
                      <strong>{scanResult.student.fullName}</strong>
                    </p>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Register No: </span>
                      <strong>{scanResult.student.registerNumber}</strong>
                    </p>
                    {resultType === 'duplicate' && (
                      <p className="text-xs text-amber-500 mt-2 font-medium">
                        This QR pass was already used. Only one entry per pass is allowed.
                      </p>
                    )}
                  </div>
                )}

                {/* MOB-088, MOB-192, MOB-274: scan_btn — stable ID + accessibility attributes */}
                <Button
                  id="scan_btn"
                  data-testid="scan_btn"
                  accessKey="s"
                  aria-label="Scan Next QR Pass"
                  role="button"
                  onClick={resumeScan}
                  variant={resultType === 'duplicate' ? 'outline' : 'default'}
                >
                  Scan Next
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Point camera at student QR pass
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
