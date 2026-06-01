import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleForgot = async () => {
    try {
      await authService.forgotPassword(email);
      setMessage('If email exists, OTP has been sent');
      setStep('reset');
    } catch {
      setError('Failed to send OTP');
    }
  };

  const handleReset = async () => {
    try {
      await authService.resetPassword(email, otp, newPassword);
      setMessage('Password reset successful. You can now login.');
    } catch {
      setError('Reset failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Reset Password</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {step === 'email' ? (
            <>
              <div><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <Button onClick={handleForgot} className="w-full">Send OTP</Button>
            </>
          ) : (
            <>
              <div><Label>OTP</Label><Input value={otp} onChange={(e) => setOtp(e.target.value)} /></div>
              <div><Label>New Password</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
              <Button onClick={handleReset} className="w-full">Reset Password</Button>
            </>
          )}
          {message && <p className="text-sm text-green-600">{message}</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Link to="/" className="block text-center text-sm">Back to home</Link>
        </CardContent>
      </Card>
    </div>
  );
}
