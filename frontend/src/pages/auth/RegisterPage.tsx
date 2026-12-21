import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services';
import { getApiErrorMessage } from '@/lib/apiError';
import { GraduationCap } from 'lucide-react';

const schema = z.object({
  fullName: z.string().min(2),
  registerNumber: z.string().min(3),
  departmentId: z.string().min(1),
  programId: z.string().min(1),
  year: z.number().min(1).max(6),
  semester: z.number().min(1).max(12),
  section: z.string().min(1),
  email: z.string().email().refine((e) => e.endsWith('@saveetha.com') || e.endsWith('@saveetha.ac.in'), 'Must use saveetha email'),
  parentEmail: z.string().email(),
  parentPhone: z.string().min(10),
  phone: z.string().min(10).optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  password: z.string().min(8),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] });

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [programs, setPrograms] = useState<{ _id: string; name: string }[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    authService.getDepartmentsPrograms()
      .then((res) => {
        setDepartments(res.data.departments || []);
        setPrograms(res.data.programs || []);
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, 'Failed to load departments and programs'));
      });
  }, []);

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, val]) => {
        if (key !== 'confirmPassword') formData.append(key, String(val));
      });
      if (photo) formData.append('profilePhoto', photo);
      const res = await authService.registerStudent(formData);
      navigate('/verify-otp', {
        state: {
          email: data.email,
          userId: res.data.userId,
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
      <div className="container mx-auto px-4 max-w-2xl">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <CardTitle>Student Registration</CardTitle>
            <CardDescription>Register with your Saveetha email (@saveetha.com or @saveetha.ac.in)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Full Name</Label>
                <Input {...register('fullName')} />
                {errors.fullName && <p className="text-sm text-red-500">{errors.fullName.message}</p>}
              </div>
              <div>
                <Label>Register Number</Label>
                <Input {...register('registerNumber')} />
              </div>
              <div>
                <Label>Section</Label>
                <Input {...register('section')} placeholder="A" />
              </div>
              <div>
                <Label>Department</Label>
                <Select {...register('departmentId')}>
                  <option value="">Select</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Program</Label>
                <Select {...register('programId')}>
                  <option value="">Select</option>
                  {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Year</Label>
                <Input type="number" {...register('year', { valueAsNumber: true })} />
              </div>
              <div>
                <Label>Semester</Label>
                <Input type="number" {...register('semester', { valueAsNumber: true })} />
              </div>
              <div>
                <Label>Student Email</Label>
                <Input type="email" {...register('email')} />
                {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
              </div>
              <div>
                <Label>Parent Email</Label>
                <Input type="email" {...register('parentEmail')} />
              </div>
              <div>
                <Label>Parent Phone</Label>
                <Input {...register('parentPhone')} />
              </div>
              <div>
                <Label>Mobile No. (optional)</Label>
                <Input {...register('phone')} placeholder="Your mobile number" />
              </div>
              <div>
                <Label>Date of Birth (optional)</Label>
                <Input type="date" {...register('dateOfBirth')} />
              </div>
              <div>
                <Label>Password</Label>
                <Input type="password" {...register('password')} />
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input type="password" {...register('confirmPassword')} />
              </div>
              <div className="md:col-span-2">
                <Label>Profile Photo</Label>
                <Input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
              </div>
              {error && <p className="md:col-span-2 text-sm text-red-500 text-center">{error}</p>}
              <div className="md:col-span-2 flex gap-4">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? 'Registering...' : 'Register'}
                </Button>
                <Link to="/" className="flex items-center"><Button type="button" variant="outline">Cancel</Button></Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
