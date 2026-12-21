import { ALLOWED_EMAIL_DOMAINS } from '../types';

export const validateEmailDomain = (email: string, role: string): boolean => {
  if (!['student', 'faculty', 'mentor', 'hod'].includes(role)) return true;
  const domain = email.split('@')[1]?.toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
};

export const getAttendanceColor = (percentage: number): 'green' | 'orange' | 'red' => {
  if (percentage > 75) return 'green';
  if (percentage >= 65) return 'orange';
  return 'red';
};

export const calculateAttendancePercentage = (
  present: number,
  total: number,
  leave: number = 0
): number => {
  if (total === 0) return 100;
  return Math.round(((present + leave) / total) * 100);
};

export const paginate = (page: number = 1, limit: number = 10) => {
  const skip = (page - 1) * limit;
  return { skip, limit: Math.min(limit, 100) };
};

export const getClientInfo = (req: { ip?: string; headers?: Record<string, string | string[] | undefined> }) => {
  const ipAddress = req.ip || (req.headers?.['x-forwarded-for'] as string) || 'unknown';
  const userAgent = (req.headers?.['user-agent'] as string) || 'unknown';
  return { ipAddress, userAgent };
};
