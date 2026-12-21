import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';
import { getApiErrorMessage } from '@/lib/apiError';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleForgot = async () => {
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setMessage(res.data?.message || 'If email exists, OTP has been sent');
      setStep('reset');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to send OTP'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setMessage('');
    if (!otp.trim() || !newPassword) {
      setError('OTP and new password are required');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword(email.trim(), otp.trim(), newPassword);
      setMessage(res.data?.message || 'Password reset successful. You can now login.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Reset failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Reset Password</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {step === 'email' ? (
            <>
              <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <Button onClick={handleForgot} className="w-full" disabled={loading}>
                {loading ? 'Sending...' : 'Send OTP'}
              </Button>
            </>
          ) : (
            <>
              <div><Label>OTP</Label><Input value={otp} onChange={(e) => setOtp(e.target.value)} /></div>
              <div><Label>New Password</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
              <Button onClick={handleReset} className="w-full" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </Button>
            </>
          )}
          {message && <p className="text-sm text-teal-400">{message}</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Link to="/" className="block text-center text-sm">Back to home</Link>
        </CardContent>
      </Card>
    </div>
  );
}
