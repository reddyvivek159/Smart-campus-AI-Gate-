/**
 * PERF-142: All page components are lazy-loaded via React.lazy() + Suspense.
 * This splits the bundle into per-route chunks, significantly reducing
 * initial load time on 3G connections.
 */
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

// ── Auth pages (small — keep eager for instant first render) ───────
import LandingPage      from '@/pages/auth/LandingPage';
import PortalPage       from '@/pages/auth/PortalPage';
import LoginPage        from '@/pages/auth/LoginPage';
import RegisterPage     from '@/pages/auth/RegisterPage';
import StaffRegisterPage from '@/pages/auth/StaffRegisterPage';
import VerifyOTPPage    from '@/pages/auth/VerifyOTPPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';

// ── Lazy-loaded pages (split into separate chunks) ─────────────────
const StudentDashboard        = lazy(() => import('@/pages/student/Dashboard'));
const StudentAttendancePage   = lazy(() => import('@/pages/student/AttendancePage'));
const StudentCoursesPage      = lazy(() => import('@/pages/student/CoursesPage'));
const StudentQrPassPage       = lazy(() => import('@/pages/student/QrPassPage'));
const StudentLeavePage        = lazy(() => import('@/pages/student/LeavePage'));
const NotificationsPage       = lazy(() => import('@/pages/shared/NotificationsPage'));
const TimetablePage           = lazy(() => import('@/pages/shared/TimetablePage'));
const MyProfilePage           = lazy(() => import('@/pages/shared/MyProfilePage'));

const FacultyDashboard        = lazy(() => import('@/pages/faculty/Dashboard'));
const FacultyCoursesPage      = lazy(() => import('@/pages/faculty/CoursesPage'));
const FacultyAttendancePage   = lazy(() => import('@/pages/faculty/AttendancePage'));
const FacultyLeaveApprovalsPage = lazy(() => import('@/pages/faculty/LeaveApprovalsPage'));
const FacultyRegistrationsPage = lazy(() => import('@/pages/faculty/RegistrationsPage'));

const MentorDashboard         = lazy(() => import('@/pages/mentor/Dashboard'));
const MentorStudentsPage      = lazy(() => import('@/pages/mentor/StudentsPage'));
const MentorLeaveApprovalsPage = lazy(() => import('@/pages/mentor/LeaveApprovalsPage'));

const HodDashboard            = lazy(() => import('@/pages/hod/Dashboard'));
const HodAnalyticsPage        = lazy(() => import('@/pages/hod/AnalyticsPage'));

const PrincipalDashboard      = lazy(() => import('@/pages/principal/Dashboard'));
const PrincipalAnalyticsPage  = lazy(() => import('@/pages/principal/AnalyticsPage'));
const PrincipalAnnouncementsPage = lazy(() => import('@/pages/principal/AnnouncementsPage'));
const PrincipalSecurityLogsPage = lazy(() => import('@/pages/principal/SecurityLogsPage'));
const PrincipalLeaveApprovalsPage = lazy(() => import('@/pages/principal/LeaveApprovalsPage'));

const SecurityDashboard       = lazy(() => import('@/pages/security/Dashboard'));
const SecurityLogsPage        = lazy(() => import('@/pages/security/LogsPage'));
const QRScannerPage           = lazy(() => import('@/pages/security/QRScannerPage'));

const AdminDashboard          = lazy(() => import('@/pages/admin/Dashboard'));
const AdminUsersPage          = lazy(() => import('@/pages/admin/UsersPage'));
const AdminDepartmentsPage    = lazy(() => import('@/pages/admin/DepartmentsPage'));
const AdminAuditLogsPage      = lazy(() => import('@/pages/admin/AuditLogsPage'));
const AdminMentorAssignmentsPage = lazy(() => import('@/pages/admin/MentorAssignmentsPage'));

// Placeholder (tiny — inline)
import { PlaceholderPage } from '@/components/PlaceholderPage';

// ── Page loading fallback ──────────────────────────────────────────
function PageLoader() {
  return (
    <div
      data-testid="page-loading"
      aria-busy="true"
      aria-label="Loading page"
      className="flex items-center justify-center min-h-[60vh]"
    >
      <div className="space-y-3 w-full max-w-md px-6">
        <div className="h-8 rounded-lg skeleton" />
        <div className="h-32 rounded-lg skeleton" />
        <div className="h-24 rounded-lg skeleton" />
      </div>
    </div>
  );
}

// ── Wrap lazy route with Suspense ──────────────────────────────────
function S({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public routes — eager loaded */}
      <Route path="/"               element={<LandingPage />} />
      <Route path="/portal"         element={<PortalPage />} />
      <Route path="/login/:role"    element={<LoginPage />} />
      <Route path="/register"       element={<RegisterPage />} />
      <Route path="/register/:role" element={<StaffRegisterPage />} />
      <Route path="/verify-otp"     element={<VerifyOTPPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Student */}
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><StudentDashboard /></S>} />
        <Route path="attendance"    element={<S><StudentAttendancePage /></S>} />
        <Route path="leave"         element={<S><StudentLeavePage /></S>} />
        <Route path="qr-pass"       element={<S><StudentQrPassPage /></S>} />
        <Route path="courses"       element={<S><StudentCoursesPage /></S>} />
        <Route path="timetable"     element={<S><TimetablePage /></S>} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* Faculty */}
      <Route path="/faculty" element={<ProtectedRoute allowedRoles={['faculty']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><FacultyDashboard /></S>} />
        <Route path="courses"       element={<S><FacultyCoursesPage /></S>} />
        <Route path="attendance"    element={<S><FacultyAttendancePage /></S>} />
        <Route path="leaves"        element={<S><FacultyLeaveApprovalsPage /></S>} />
        <Route path="registrations" element={<S><FacultyRegistrationsPage /></S>} />
        <Route path="timetable"     element={<S><TimetablePage /></S>} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* Mentor */}
      <Route path="/mentor" element={<ProtectedRoute allowedRoles={['mentor']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><MentorDashboard /></S>} />
        <Route path="students"      element={<S><MentorStudentsPage /></S>} />
        <Route path="leaves"        element={<S><MentorLeaveApprovalsPage /></S>} />
        <Route path="reports"       element={<PlaceholderPage title="Reports" description="Use dashboard stats; detailed PDF export coming soon." />} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* HOD */}
      <Route path="/hod" element={<ProtectedRoute allowedRoles={['hod']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><HodDashboard /></S>} />
        <Route path="analytics"     element={<S><HodAnalyticsPage /></S>} />
        <Route path="faculty"       element={<S><HodAnalyticsPage /></S>} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* Principal */}
      <Route path="/principal" element={<ProtectedRoute allowedRoles={['principal']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><PrincipalDashboard /></S>} />
        <Route path="analytics"     element={<S><PrincipalAnalyticsPage /></S>} />
        <Route path="announcements" element={<S><PrincipalAnnouncementsPage /></S>} />
        <Route path="leaves"        element={<S><PrincipalLeaveApprovalsPage /></S>} />
        <Route path="security"      element={<S><PrincipalSecurityLogsPage /></S>} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* Security */}
      <Route path="/security" element={<ProtectedRoute allowedRoles={['security']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<S><SecurityDashboard /></S>} />
        <Route path="scanner"       element={<S><QRScannerPage /></S>} />
        <Route path="logs"          element={<S><SecurityLogsPage /></S>} />
        <Route path="notifications" element={<S><NotificationsPage /></S>} />
        <Route path="profile"       element={<S><MyProfilePage /></S>} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"          element={<S><AdminDashboard /></S>} />
        <Route path="users"              element={<S><AdminUsersPage /></S>} />
        <Route path="mentor-assignments" element={<S><AdminMentorAssignmentsPage /></S>} />
        <Route path="departments"        element={<S><AdminDepartmentsPage /></S>} />
        <Route path="audit-logs"         element={<S><AdminAuditLogsPage /></S>} />
        <Route path="notifications"      element={<S><NotificationsPage /></S>} />
        <Route path="profile"            element={<S><MyProfilePage /></S>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
