import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

import LandingPage from '@/pages/auth/LandingPage';
import PortalPage from '@/pages/auth/PortalPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import StaffRegisterPage from '@/pages/auth/StaffRegisterPage';
import VerifyOTPPage from '@/pages/auth/VerifyOTPPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';

import StudentDashboard from '@/pages/student/Dashboard';
import StudentAttendancePage from '@/pages/student/AttendancePage';
import StudentCoursesPage from '@/pages/student/CoursesPage';
import StudentQrPassPage from '@/pages/student/QrPassPage';
import NotificationsPage from '@/pages/shared/NotificationsPage';
import StudentLeavePage from '@/pages/student/LeavePage';

import FacultyDashboard from '@/pages/faculty/Dashboard';
import FacultyCoursesPage from '@/pages/faculty/CoursesPage';
import FacultyAttendancePage from '@/pages/faculty/AttendancePage';
import FacultyLeaveApprovalsPage from '@/pages/faculty/LeaveApprovalsPage';
import FacultySlotsPage from '@/pages/faculty/SlotsPage';
import FacultyRegistrationsPage from '@/pages/faculty/RegistrationsPage';

import MentorDashboard from '@/pages/mentor/Dashboard';
import MentorStudentsPage from '@/pages/mentor/StudentsPage';
import MentorLeaveApprovalsPage from '@/pages/mentor/LeaveApprovalsPage';

import HodDashboard from '@/pages/hod/Dashboard';
import HodAnalyticsPage from '@/pages/hod/AnalyticsPage';

import PrincipalDashboard from '@/pages/principal/Dashboard';
import PrincipalAnnouncementsPage from '@/pages/principal/AnnouncementsPage';
import PrincipalSecurityLogsPage from '@/pages/principal/SecurityLogsPage';
import PrincipalLeaveApprovalsPage from '@/pages/principal/LeaveApprovalsPage';

import SecurityDashboard from '@/pages/security/Dashboard';
import SecurityLogsPage from '@/pages/security/LogsPage';
import QRScannerPage from '@/pages/security/QRScannerPage';

import AdminDashboard from '@/pages/admin/Dashboard';
import AdminUsersPage from '@/pages/admin/UsersPage';
import AdminDepartmentsPage from '@/pages/admin/DepartmentsPage';
import AdminAuditLogsPage from '@/pages/admin/AuditLogsPage';
import AdminMentorAssignmentsPage from '@/pages/admin/MentorAssignmentsPage';

import TimetablePage from '@/pages/shared/TimetablePage';
import MyProfilePage from '@/pages/shared/MyProfilePage';
import { PlaceholderPage } from '@/components/PlaceholderPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/portal" element={<PortalPage />} />
      <Route path="/login/:role" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/register/:role" element={<StaffRegisterPage />} />
      <Route path="/verify-otp" element={<VerifyOTPPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="attendance" element={<StudentAttendancePage />} />
        <Route path="leave" element={<StudentLeavePage />} />
        <Route path="qr-pass" element={<StudentQrPassPage />} />
        <Route path="courses" element={<StudentCoursesPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/faculty" element={<ProtectedRoute allowedRoles={['faculty']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<FacultyDashboard />} />
        <Route path="courses" element={<FacultyCoursesPage />} />
        <Route path="attendance" element={<FacultyAttendancePage />} />
        <Route path="leaves" element={<FacultyLeaveApprovalsPage />} />
        <Route path="slots" element={<FacultySlotsPage />} />
        <Route path="registrations" element={<FacultyRegistrationsPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/mentor" element={<ProtectedRoute allowedRoles={['mentor']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<MentorDashboard />} />
        <Route path="students" element={<MentorStudentsPage />} />
        <Route path="leaves" element={<MentorLeaveApprovalsPage />} />
        <Route path="reports" element={<PlaceholderPage title="Reports" description="Use dashboard stats; detailed PDF export coming soon." />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/hod" element={<ProtectedRoute allowedRoles={['hod']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<HodDashboard />} />
        <Route path="analytics" element={<HodAnalyticsPage />} />
        <Route path="faculty" element={<HodAnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/principal" element={<ProtectedRoute allowedRoles={['principal']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PrincipalDashboard />} />
        <Route path="analytics" element={<PrincipalDashboard />} />
        <Route path="announcements" element={<PrincipalAnnouncementsPage />} />
        <Route path="leaves" element={<PrincipalLeaveApprovalsPage />} />
        <Route path="security" element={<PrincipalSecurityLogsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/security" element={<ProtectedRoute allowedRoles={['security']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<SecurityDashboard />} />
        <Route path="scanner" element={<QRScannerPage />} />
        <Route path="logs" element={<SecurityLogsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="mentor-assignments" element={<AdminMentorAssignmentsPage />} />
        <Route path="departments" element={<AdminDepartmentsPage />} />
        <Route path="audit-logs" element={<AdminAuditLogsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<MyProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
