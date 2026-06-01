export type UserRole = 'student' | 'faculty' | 'mentor' | 'hod' | 'principal' | 'security' | 'admin';

export interface UserProfile {
  _id?: string;
  fullName?: string;
  name?: string;
  registerNumber?: string;
  employeeId?: string;
  securityId?: string;
  department?: { name: string; code: string };
  program?: { name: string };
  year?: number;
  semester?: number;
  section?: string;
  profilePhoto?: string;
  designation?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  profile?: UserProfile;
}

export interface LeaveRequest {
  _id: string;
  leaveType: string;
  reason: string;
  fromDate: string;
  toDate: string;
  status: string;
  isEmergency: boolean;
  documentUrl?: string;
  course?: {
    _id: string;
    courseCode: string;
    courseName: string;
    section?: string;
    facultyId?: { name: string; employeeId?: string };
  };
  aiReview?: {
    recommendation: string;
    confidenceScore: number;
    explanation: string;
  };
  /** Populated from API */
  aiReviewId?: {
    recommendation: string;
    confidenceScore: number;
    explanation: string;
  };
  student?: UserProfile;
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalStudents?: number;
  totalFaculty?: number;
  pendingLeaves?: number;
  attendanceRate?: number;
  todayExits?: number;
  todayEntries?: number;
  activePermissions?: number;
}
