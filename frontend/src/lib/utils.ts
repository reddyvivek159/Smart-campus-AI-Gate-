import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getAttendanceColor(percentage: number): string {
  if (percentage > 75) return 'text-teal-400 bg-teal-500/15';
  if (percentage >= 65) return 'text-orange-400 bg-orange-500/15';
  return 'text-red-400 bg-red-500/15';
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Matches backend QR expiry: valid through end of leave toDate (23:59:59.999). */
export function isLeaveQrActive(toDate: string | Date): boolean {
  const end = new Date(toDate);
  end.setHours(23, 59, 59, 999);
  return end.getTime() >= Date.now();
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    student: 'Student',
    faculty: 'Faculty',
    mentor: 'Mentor',
    hod: 'HOD',
    principal: 'Principal',
    security: 'Security',
    admin: 'Admin',
  };
  return labels[role] || role;
}

export function getDashboardPath(role: string): string {
  return `/${role}/dashboard`;
}
