import api from './api';
import { UserRole } from '@/types';

export const authService = {
  login: (email: string, password: string, role: UserRole) =>
    api.post('/auth/login', { email, password, role }),
  registerStudent: (data: FormData) => api.post('/auth/register/student', data),
  registerStaff: (data: Record<string, unknown>) => api.post('/auth/register/staff/admin', data),
  registerStaffPublic: (data: Record<string, unknown>) => api.post('/auth/register/staff', data),
  verifyOTP: (email: string, otp: string, type: string) =>
    api.post('/auth/verify-otp', { email, otp, type }),
  resendOTP: (email: string, type: string) => api.post('/auth/resend-otp', { email, type }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (email: string, otp: string, newPassword: string) =>
    api.post('/auth/reset-password', { email, otp, newPassword }),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  getDepartmentsPrograms: () => api.get('/auth/departments-programs'),
};

export const leaveService = {
  submit: (data: FormData) => api.post('/leaves', data),
  getAll: (params?: Record<string, string>) => api.get('/leaves', { params }),
  getMyLeaves: () => api.get('/leaves/my-leaves'),
  getById: (id: string) => api.get(`/leaves/${id}`),
  facultyApprove: (id: string) => api.patch(`/leaves/${id}/faculty-approve`),
  mentorApprove: (id: string) => api.patch(`/leaves/${id}/mentor-approve`),
  principalApprove: (id: string) => api.patch(`/leaves/${id}/principal-approve`),
  reject: (id: string, reason: string) => api.patch(`/leaves/${id}/reject`, { reason }),
  triggerAI: (id: string) => api.post(`/leaves/${id}/ai-review`),
};

export const courseService = {
  getAll: (params?: Record<string, string>) => api.get('/courses', { params }),
  getMyCourses: () => api.get('/courses/my-courses'),
  getMyRegistrations: () => api.get('/courses/my-registrations'),
  getCourseRegistrations: (params?: Record<string, string>) => api.get('/courses/registrations', { params }),
  registerForCourse: (courseId: string) => api.post(`/courses/${courseId}/register`),
  reviewRegistration: (regId: string, status: string, remarks?: string) =>
    api.patch(`/courses/registrations/${regId}/review`, { status, remarks }),
  create: (data: Record<string, unknown>) => api.post('/courses', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/courses/${id}`, data),
  delete: (id: string) => api.delete(`/courses/${id}`),
};

export const slotService = {
  getAll: () => api.get('/slots'),
  create: (data: Record<string, unknown>) => api.post('/slots', data),
  register: (slotId: string) => api.post(`/slots/${slotId}/register`),
  getMyRegistrations: () => api.get('/slots/my-registrations'),
  getFacultyRegistrations: (params?: Record<string, string>) =>
    api.get('/slots/registrations', { params }),
  reviewRegistration: (id: string, status: string, remarks?: string) =>
    api.patch(`/slots/registrations/${id}`, { status, remarks }),
};

export const attendanceService = {
  getMyAttendance: () => api.get('/attendance/my'),
  getTodayActivity: () => api.get('/attendance/today-activity'),
  getSessions: (courseId: string) => api.get(`/attendance/sessions/course/${courseId}`),
  getSessionRecords: (sessionId: string) => api.get(`/attendance/sessions/${sessionId}/records`),
  createSession: (data: Record<string, unknown>) => api.post('/attendance/sessions', data),
  markAttendance: (sessionId: string, data: Record<string, unknown>) =>
    api.post(`/attendance/sessions/${sessionId}/mark`, data),
  markBulk: (sessionId: string, data: Record<string, unknown>) =>
    api.post(`/attendance/sessions/${sessionId}/bulk`, data),
  getCourseSummary: (courseId: string) => api.get(`/attendance/course/${courseId}/summary`),
};

export const qrService = {
  getMyPasses: () => api.get('/qr/my-passes'),
  getPassByLeave: (leaveId: string) => api.get(`/qr/leave/${leaveId}`),
  generatePass: (leaveId: string) => api.post(`/qr/generate/${leaveId}`),
};

export const securityService = {
  scanQR: (token: string) => api.post('/security/scan', { token }),
  logExit: (passId: string) => api.post(`/security/exit/${passId}`),
  logEntry: (passId: string) => api.post(`/security/entry/${passId}`),
  getTodayStats: () => api.get('/security/today-stats'),
  getLogs: () => api.get('/security/logs'),
};

export const notificationService = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getAttendanceTrends: () => api.get('/analytics/attendance-trends'),
  getLeaveTrends: () => api.get('/analytics/leave-trends'),
};

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: Record<string, string>) => api.get('/admin/users', { params }),
  getUserById: (id: string) => api.get(`/admin/users/${id}`),
  updateUserStatus: (id: string, status: string) => api.patch(`/admin/users/${id}/status`, { status }),
  activateUser: (id: string) => api.patch(`/admin/users/${id}/activate`),
  deactivateUser: (id: string) => api.patch(`/admin/users/${id}/deactivate`),
  suspendUser: (id: string) => api.patch(`/admin/users/${id}/suspend`),
  getAuditLogs: () => api.get('/admin/audit-logs'),
  getDepartments: () => api.get('/departments'),
  createDepartment: (data: Record<string, unknown>) => api.post('/departments', data),
  getMentors: () => api.get('/admin/mentors'),
  getMentorAssignments: (mentorId: string) => api.get(`/admin/mentors/${mentorId}/assignments`),
  updateMentorAssignments: (mentorId: string, studentIds: string[]) =>
    api.put(`/admin/mentors/${mentorId}/assignments`, { studentIds }),
};

export const announcementService = {
  getAll: () => api.get('/announcements'),
  create: (data: FormData) => api.post('/announcements', data),
};

export const searchService = {
  global: (q: string) => api.get('/search', { params: { q } }),
};

export const mentorService = {
  getStudents: () => api.get('/mentor/students'),
  getLeaveRequests: () => api.get('/mentor/leave-requests'),
  getReport: () => api.get('/mentor/reports'),
};

export const hodService = {
  getAnalytics: () => api.get('/hod/analytics'),
  getFaculty: () => api.get('/hod/faculty'),
  getStudents: () => api.get('/hod/students'),
  getAttendanceReport: () => api.get('/hod/attendance-report'),
};

export const principalService = {
  getAnalytics: () => api.get('/principal/analytics'),
  getDetailedAnalytics: () => api.get('/principal/detailed-analytics'),
  getDepartments: () => api.get('/principal/departments'),
  getSecurityLogs: () => api.get('/principal/security-logs'),
  getLeaveRequests: () => api.get('/principal/leave-requests'),
};

export const timetableService = {
  getAll: (params?: Record<string, string>) => api.get('/timetable', { params }),
  getToday: () => api.get('/timetable/today'),
};
