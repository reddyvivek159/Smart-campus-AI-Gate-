import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';
import { getApiErrorMessage } from '@/lib/apiError';
import { UserRole } from '@/types';
import { getRoleLabel } from '@/lib/utils';
import { GraduationCap } from 'lucide-react';

const STAFF_ROLES: UserRole[] = ['faculty', 'mentor', 'hod', 'principal', 'security'];

type FormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  employeeId?: string;
  securityId?: string;
  departmentId?: string;
  designation?: string;
};

export default function StaffRegisterPage() {
  const { role } = useParams<{ role: UserRole }>();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  useEffect(() => {
    if (!role || !STAFF_ROLES.includes(role)) return;
    if (['faculty', 'mentor', 'hod'].includes(role)) {
      authService.getDepartmentsPrograms()
        .then((res) => {
          setDepartments(res.data.departments || []);
        })
        .catch((err) => {
          setError(getApiErrorMessage(err, 'Failed to load departments'));
        });
    }
  }, [role]);

  if (!role || !STAFF_ROLES.includes(role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">Invalid registration role.</p>
            <Link to="/" className="block text-center mt-4 text-primary">Back to home</Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const needsDepartment = ['faculty', 'mentor', 'hod'].includes(role);
  const isSecurity = role === 'security';
  const isFaculty = role === 'faculty';
  const needsSaveethaEmail = ['faculty', 'mentor', 'hod'].includes(role);

  const onSubmit = async (data: FormData) => {
    if (data.password !== data.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (needsSaveethaEmail && !data.email.endsWith('@saveetha.com') && !data.email.endsWith('@saveetha.ac.in')) {
      setError('Email must be @saveetha.com or @saveetha.ac.in');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        role,
        name: data.name,
        email: data.email,
        password: data.password,
      };
      if (isSecurity) {
        payload.securityId = data.securityId;
      } else {
        payload.employeeId = data.employeeId;
      }
      if (needsDepartment) payload.departmentId = data.departmentId;
      if (isFaculty) payload.designation = data.designation;

      const res = await authService.registerStaffPublic(payload);
      navigate('/verify-otp', {
        state: {
          email: data.email,
          verifyType: 'staff_email',
          role,
          pendingMessage: res.data.message,
        },
      });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-8 bg-background">
      <div className="container mx-auto px-4 max-w-lg">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <CardTitle>{getRoleLabel(role)} Registration</CardTitle>
            <CardDescription>
              Create your account. After email verification, an admin must activate your account before login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input {...register('name', { required: true })} />
              </div>
              {isSecurity ? (
                <div>
                  <Label>Security ID</Label>
                  <Input {...register('securityId', { required: true })} />
                </div>
              ) : (
                <div>
                  <Label>Employee ID</Label>
                  <Input {...register('employeeId', { required: true })} />
                </div>
              )}
              {needsDepartment && (
                <div>
                  <Label>Department</Label>
                  <Select {...register('departmentId', { required: true })}>
                    <option value="">Select department</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))}
                  </Select>
                </div>
              )}
              {isFaculty && (
                <div>
                  <Label>Designation</Label>
                  <Input {...register('designation', { required: true })} placeholder="Assistant Professor" />
                </div>
              )}
              <div>
                <Label>Email</Label>
                <Input type="email" {...register('email', { required: true })} />
                {needsSaveethaEmail && (
                  <p className="text-xs text-muted-foreground mt-1">Use @saveetha.com or @saveetha.ac.in</p>
                )}
              </div>
              <div>
                <Label>Password</Label>
                <Input type="password" {...register('password', { required: true, minLength: 8 })} />
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input type="password" {...register('confirmPassword', { required: true })} />
              </div>
              {error && <p className="text-sm text-red-500 text-center">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Registering...' : 'Register'}
              </Button>
              <div className="flex justify-between text-sm">
                <Link to={`/login/${role}`} className="text-primary hover:underline">Already have an account?</Link>
                <Link to="/" className="text-muted-foreground hover:underline">Back</Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
