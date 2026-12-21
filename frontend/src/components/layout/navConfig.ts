import { UserRole } from '@/types';
import {
  LayoutDashboard, BookOpen, Calendar, FileText, QrCode, Bell,
  Users, ClipboardCheck, BarChart3, Shield, ScanLine, Settings,
  GraduationCap, Megaphone, UserCheck, UserCircle,
} from 'lucide-react';

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const roleNavItems: Record<UserRole, NavItem[]> = {
  student: [
    { title: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
    { title: 'Attendance', href: '/student/attendance', icon: ClipboardCheck },
    { title: 'Leave', href: '/student/leave', icon: FileText },
    { title: 'QR Pass', href: '/student/qr-pass', icon: QrCode },
    { title: 'Courses', href: '/student/courses', icon: BookOpen },
    { title: 'Timetable', href: '/student/timetable', icon: Calendar },
    { title: 'Notifications', href: '/student/notifications', icon: Bell },
    { title: 'My Profile', href: '/student/profile', icon: UserCircle },
  ],
  faculty: [
    { title: 'Dashboard',        href: '/faculty/dashboard',      icon: LayoutDashboard },
    { title: 'Courses',          href: '/faculty/courses',         icon: BookOpen },
    { title: 'Attendance',       href: '/faculty/attendance',      icon: ClipboardCheck },
    { title: 'Leave Approvals',  href: '/faculty/leaves',          icon: FileText },
    { title: 'Registrations',    href: '/faculty/registrations',   icon: UserCheck },
    { title: 'Timetable',        href: '/faculty/timetable',       icon: Calendar },
    { title: 'Notifications',    href: '/faculty/notifications',   icon: Bell },
    { title: 'My Profile',       href: '/faculty/profile',         icon: UserCircle },
  ],
  mentor: [
    { title: 'Dashboard', href: '/mentor/dashboard', icon: LayoutDashboard },
    { title: 'My Students', href: '/mentor/students', icon: Users },
    { title: 'Leave Approvals', href: '/mentor/leaves', icon: FileText },
    { title: 'Reports', href: '/mentor/reports', icon: BarChart3 },
    { title: 'Notifications', href: '/mentor/notifications', icon: Bell },
    { title: 'My Profile', href: '/mentor/profile', icon: UserCircle },
  ],
  hod: [
    { title: 'Dashboard', href: '/hod/dashboard', icon: LayoutDashboard },
    { title: 'Analytics', href: '/hod/analytics', icon: BarChart3 },
    { title: 'Faculty', href: '/hod/faculty', icon: Users },
    { title: 'Notifications', href: '/hod/notifications', icon: Bell },
    { title: 'My Profile', href: '/hod/profile', icon: UserCircle },
  ],
  principal: [
    { title: 'Dashboard', href: '/principal/dashboard', icon: LayoutDashboard },
    { title: 'Analytics', href: '/principal/analytics', icon: BarChart3 },
    { title: 'Announcements', href: '/principal/announcements', icon: Megaphone },
    { title: 'Leave Approvals', href: '/principal/leaves', icon: FileText },
    { title: 'Security Logs', href: '/principal/security', icon: Shield },
    { title: 'Notifications', href: '/principal/notifications', icon: Bell },
    { title: 'My Profile', href: '/principal/profile', icon: UserCircle },
  ],
  security: [
    { title: 'Dashboard', href: '/security/dashboard', icon: LayoutDashboard },
    { title: 'QR Scanner', href: '/security/scanner', icon: ScanLine },
    { title: 'Logs', href: '/security/logs', icon: Shield },
    { title: 'Notifications', href: '/security/notifications', icon: Bell },
    { title: 'My Profile', href: '/security/profile', icon: UserCircle },
  ],
  admin: [
    { title: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { title: 'Users', href: '/admin/users', icon: Users },
    { title: 'Mentor Assignments', href: '/admin/mentor-assignments', icon: GraduationCap },
    { title: 'Departments', href: '/admin/departments', icon: Settings },
    { title: 'Audit Logs', href: '/admin/audit-logs', icon: UserCheck },
    { title: 'Notifications', href: '/admin/notifications', icon: Bell },
    { title: 'My Profile', href: '/admin/profile', icon: UserCircle },
  ],
};
