import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';
import { UserRole } from '@/types';

export default function VerifyOTPPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || '';
  const initialVerifyType = location.state?.verifyType as string | undefined;
  const staffRole = location.state?.role as UserRole | undefined;

  const isStaffFlow = initialVerifyType === 'staff_email';

  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'student_email' | 'parent_email' | 'staff_email'>(
    isStaffFlow ? 'staff_email' : 'student_email'
  );
  const [parentEmail, setParentEmail] = useState('');
  const [message, setMessage] = useState(location.state?.pendingMessage || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authService.verifyOTP(email, otp, step);
      setMessage(res.data.message);
      if (res.data.parentEmail) setParentEmail(res.data.parentEmail);

      if (step === 'staff_email') {
        navigate(`/login/${staffRole || 'faculty'}`, {
          state: { message: res.data.message },
        });
        return;
      }

      if (step === 'student_email') {
        setStep('parent_email');
        setOtp('');
      } else {
        navigate('/login/student', {
          state: { message: res.data.message },
        });
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      const res = await authService.resendOTP(email, step);
      setMessage(res.data.message);
    } catch {
      setError('Failed to resend OTP');
    }
  };

  const title =
    step === 'staff_email'
      ? 'Verify Email'
      : step === 'student_email'
        ? 'Verify Student Email'
        : 'Verify Parent Email';

  const description =
    step === 'staff_email'
      ? `Enter the 6-digit OTP sent to ${email}`
      : step === 'student_email'
        ? `Enter the 6-digit OTP sent to ${email}`
        : `Enter the 6-digit OTP sent to ${parentEmail || 'parent email'}`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>OTP</Label>
            <Input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              placeholder="000000"
              className="text-center text-2xl tracking-widest"
            />
          </div>
          {message && <p className="text-sm text-green-600">{message}</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button onClick={handleVerify} className="w-full" disabled={loading || otp.length !== 6}>
            {loading ? 'Verifying...' : 'Verify OTP'}
          </Button>
          <Button variant="outline" onClick={handleResend} className="w-full">
            Resend OTP
          </Button>
          <Link to="/" className="block text-center text-sm text-muted-foreground">
            Back to home
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
