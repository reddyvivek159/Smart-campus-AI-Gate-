export enum UserRole {
  STUDENT = 'student',
  FACULTY = 'faculty',
  MENTOR = 'mentor',
  HOD = 'hod',
  PRINCIPAL = 'principal',
  SECURITY = 'security',
  ADMIN = 'admin',
}

export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  LOCKED = 'locked',
}

export enum LeaveStatus {
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  FACULTY_APPROVED = 'faculty_approved',
  MENTOR_APPROVED = 'mentor_approved',
  PRINCIPAL_APPROVED = 'principal_approved',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum LeaveType {
  MEDICAL = 'medical',
  PERSONAL = 'personal',
  EMERGENCY = 'emergency',
  ACADEMIC = 'academic',
  OTHER = 'other',
}

export enum SlotStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  FULL = 'full',
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LEAVE = 'leave',
}

export enum AIRecommendation {
  RECOMMENDED = 'recommended',
  NEUTRAL = 'neutral',
  NOT_RECOMMENDED = 'not_recommended',
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum NotificationCategory {
  LEAVE = 'leave',
  ATTENDANCE = 'attendance',
  COURSES = 'courses',
  SECURITY = 'security',
  ANNOUNCEMENTS = 'announcements',
  SYSTEM = 'system',
}

export enum AnnouncementAudience {
  STUDENTS = 'students',
  FACULTY = 'faculty',
  MENTORS = 'mentors',
  HODS = 'hods',
  SECURITY = 'security',
  ADMIN = 'admin',
  EVERYONE = 'everyone',
}

export const ALLOWED_EMAIL_DOMAINS = ['saveetha.com', 'saveetha.ac.in'];

export interface JwtPayload {
  userId: string;
  role: UserRole;
  email: string;
}

export interface AuthRequest extends Express.Request {
  user?: JwtPayload;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
