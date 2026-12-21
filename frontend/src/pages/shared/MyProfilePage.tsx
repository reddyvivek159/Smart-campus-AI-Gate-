import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services';
import { getRoleLabel } from '@/lib/utils';
import { UserRole } from '@/types';
import { User } from 'lucide-react';

type ProfileRecord = Record<string, unknown>;

function formatDob(value: unknown): string {
  if (!value) return '—';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function deptName(dept: unknown): string {
  if (!dept || typeof dept !== 'object') return '—';
  return String((dept as { name?: string }).name ?? '—');
}

function programName(prog: unknown): string {
  if (!prog || typeof prog !== 'object') return '—';
  return String((prog as { name?: string }).name ?? '—');
}

function buildProfileFields(
  role: UserRole,
  email: string,
  profile: ProfileRecord | null
): { left: { label: string; value: string }[]; right: { label: string; value: string }[]; photoUrl?: string; displayName: string } {
  if (!profile) {
    return {
      displayName: email,
      left: [{ label: 'Email', value: email }],
      right: [{ label: 'Role', value: getRoleLabel(role) }],
    };
  }

  switch (role) {
    case 'student': {
      const program = programName(profile.program);
      const year = profile.year != null ? String(profile.year) : '';
      const semester = profile.semester != null ? String(profile.semester) : '';
      const section = profile.section ? String(profile.section) : '';
      const programLine = [program, year && `Year ${year}`, semester && `Sem ${semester}`, section && `Sec ${section}`]
        .filter(Boolean)
        .join(' · ');

      return {
        displayName: String(profile.fullName ?? 'Student'),
        photoUrl: profile.profilePhoto ? String(profile.profilePhoto) : undefined,
        left: [
          { label: 'Name', value: String(profile.fullName ?? '—') },
          { label: 'Date of Birth', value: formatDob(profile.dateOfBirth) },
          { label: 'Email', value: email },
        ],
        right: [
          { label: 'Reg No.', value: String(profile.registerNumber ?? '—') },
          { label: 'Program', value: programLine || '—' },
          { label: 'Mobile No.', value: String(profile.phone || profile.parentPhone || '—') },
        ],
      };
    }
    case 'faculty':
      return {
        displayName: String(profile.name ?? 'Faculty'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
          { label: 'Department', value: deptName(profile.department) },
        ],
        right: [
          { label: 'Employee ID', value: String(profile.employeeId ?? '—') },
          { label: 'Designation', value: String(profile.designation ?? '—') },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    case 'mentor':
      return {
        displayName: String(profile.name ?? 'Mentor'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
          { label: 'Department', value: deptName(profile.department) },
        ],
        right: [
          { label: 'Employee ID', value: String(profile.employeeId ?? '—') },
          { label: 'Assigned Students', value: String((profile.assignedStudents as unknown[])?.length ?? 0) },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    case 'hod':
      return {
        displayName: String(profile.name ?? 'HOD'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
        ],
        right: [
          { label: 'Employee ID', value: String(profile.employeeId ?? '—') },
          { label: 'Department', value: deptName(profile.department) },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    case 'principal':
      return {
        displayName: String(profile.name ?? 'Principal'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
        ],
        right: [
          { label: 'Employee ID', value: String(profile.employeeId ?? '—') },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    case 'security':
      return {
        displayName: String(profile.name ?? 'Security'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
        ],
        right: [
          { label: 'Security ID', value: String(profile.securityId ?? '—') },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    case 'admin':
      return {
        displayName: String(profile.name ?? 'Admin'),
        left: [
          { label: 'Name', value: String(profile.name ?? '—') },
          { label: 'Email', value: email },
        ],
        right: [
          { label: 'Employee ID', value: String(profile.employeeId ?? '—') },
          { label: 'Super Admin', value: profile.isSuperAdmin ? 'Yes' : 'No' },
          { label: 'Role', value: getRoleLabel(role) },
        ],
      };
    default:
      return {
        displayName: email,
        left: [{ label: 'Email', value: email }],
        right: [{ label: 'Role', value: getRoleLabel(role) }],
      };
  }
}

function ProfileColumn({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="space-y-6">
      {items.map((item) => (
        <div key={item.label}>
          <p className="text-sm text-muted-foreground mb-1">{item.label}</p>
          <p className="text-base font-semibold text-foreground uppercase tracking-wide break-words">
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function MyProfilePage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => authService.getMe().then((r) => r.data),
  });

  if (isLoading) {
    return <p className="text-muted-foreground">Loading profile…</p>;
  }

  if (isError || !data?.user) {
    return <p className="text-red-600">Could not load profile.</p>;
  }

  const { user } = data;
  const profile = (user.profile ?? null) as ProfileRecord | null;
  const fields = buildProfileFields(user.role as UserRole, user.email, profile);
  const initials = fields.displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-5xl">
      <h1 className="text-3xl font-bold text-foreground mb-4">My Profile</h1>
      <hr className="border-border mb-8" />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_auto] gap-10 items-start">
        <ProfileColumn items={fields.left} />
        <ProfileColumn items={fields.right} />

        <div className="flex justify-center lg:justify-end">
          {fields.photoUrl ? (
            <img
              src={fields.photoUrl}
              alt={fields.displayName}
              className="w-40 h-48 object-cover rounded-xl border border-border bg-muted shadow-sm"
            />
          ) : (
            <div className="w-40 h-48 rounded-xl border border-border bg-muted flex flex-col items-center justify-center text-muted-foreground shadow-sm">
              <User className="h-12 w-12 mb-2" />
              <span className="text-lg font-semibold">{initials}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
