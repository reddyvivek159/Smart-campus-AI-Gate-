import { useState } from 'react';
import { useNavigate, useParams, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { getRoleLabel, getDashboardPath } from '@/lib/utils';
import { UserRole } from '@/types';
import { GraduationCap, ArrowLeft } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { role } = useParams<{ role: UserRole }>();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const location = useLocation();
  const pendingMessage = (location.state as { message?: string })?.message;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    if (!role) return;
    setLoading(true);
    setError('');
    try {
      const res = await authService.login(data.email, data.password, role);
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate(getDashboardPath(role));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  if (!role) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-50 to-white p-4">
      <Card className="w-full max-w-md border-sky-100 shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-6 w-6" />
          </div>
          <CardTitle>{getRoleLabel(role)} Login</CardTitle>
          <CardDescription>Sign in to SMARTCAMPUS AI Portal</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@saveetha.ac.in" {...register('email')} />
              {errors.email && <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" {...register('password')} />
              {errors.password && <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>}
            </div>
            {pendingMessage && (
              <p className="text-sm text-amber-800 bg-amber-50 p-3 rounded-md border border-amber-100">{pendingMessage}</p>
            )}
            {error && <p className="text-sm text-red-500 text-center">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <div className="mt-4 flex justify-between text-sm">
            <Link to="/portal" className="flex items-center gap-1 text-muted-foreground hover:text-primary">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <div className="flex gap-3">
              <Link to={role === 'student' ? '/register' : `/register/${role}`} className="text-primary hover:underline">
                Register
              </Link>
              <Link to="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
