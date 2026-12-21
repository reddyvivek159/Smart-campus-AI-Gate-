/**
 * All searchable module shortcuts across every role.
 * These are matched locally (no API call) and shown first in results.
 */

export interface ModuleItem {
  title: string;
  description: string;
  href: string;
  category: string;
  keywords: string[];   // words that trigger this module
  roles: string[];      // which roles can see it (* = all)
}

export const ALL_MODULES: ModuleItem[] = [
  // ── Student ──────────────────────────────────────────────────────
  { title: 'Student Dashboard',      description: 'Student overview',                href: '/student/dashboard',  category: 'Dashboards',     keywords: ['dashboard', 'student', 'home', 'overview'],                            roles: ['student'] },
  { title: 'My Attendance',          description: 'View attendance records',          href: '/student/attendance', category: 'Attendance',     keywords: ['attendance', 'present', 'absent', 'percentage', 'record'],             roles: ['student'] },
  { title: 'Apply Leave',            description: 'Submit a leave request',           href: '/student/leave',      category: 'Leave',          keywords: ['leave', 'apply', 'request', 'medical', 'emergency'],                   roles: ['student'] },
  { title: 'QR Pass',                description: 'View QR gate pass',                href: '/student/qr-pass',    category: 'Security',       keywords: ['qr', 'pass', 'gate', 'permission'],                                    roles: ['student'] },
  { title: 'My Courses',             description: 'Browse and register for courses',  href: '/student/courses',    category: 'Courses',        keywords: ['course', 'courses', 'register', 'enroll', 'subject'],                  roles: ['student'] },

  // ── Faculty ───────────────────────────────────────────────────────
  { title: 'Faculty Dashboard',      description: 'Faculty overview',                href: '/faculty/dashboard',      category: 'Dashboards',     keywords: ['dashboard', 'faculty', 'home'],                                        roles: ['faculty'] },
  { title: 'Course Management',      description: 'Create and manage courses',        href: '/faculty/courses',        category: 'Courses',        keywords: ['course', 'courses', 'create', 'manage', 'subject'],                    roles: ['faculty'] },
  { title: 'Mark Attendance',        description: 'Mark student attendance',          href: '/faculty/attendance',     category: 'Attendance',     keywords: ['attendance', 'mark', 'present', 'absent', 'session'],                  roles: ['faculty'] },
  { title: 'Leave Approvals',        description: 'Review student leave requests',    href: '/faculty/leaves',         category: 'Leave',          keywords: ['leave', 'approval', 'approve', 'reject', 'request'],                   roles: ['faculty'] },
  { title: 'Registration Requests',  description: 'Approve student course registrations', href: '/faculty/registrations', category: 'Courses',   keywords: ['registration', 'requests', 'enroll', 'approve'],                       roles: ['faculty'] },

  // ── Mentor ────────────────────────────────────────────────────────
  { title: 'Mentor Dashboard',       description: 'Mentor overview',                 href: '/mentor/dashboard',   category: 'Dashboards',     keywords: ['dashboard', 'mentor', 'home'],                                         roles: ['mentor'] },
  { title: 'My Students',            description: 'View assigned mentees',            href: '/mentor/students',    category: 'Users',          keywords: ['students', 'mentees', 'assigned', 'mentoring'],                        roles: ['mentor'] },
  { title: 'Mentor Leave Approvals', description: 'Approve mentee leave requests',   href: '/mentor/leaves',      category: 'Leave',          keywords: ['leave', 'approval', 'mentee', 'approve'],                              roles: ['mentor'] },

  // ── HOD ───────────────────────────────────────────────────────────
  { title: 'HOD Dashboard',          description: 'Department overview',              href: '/hod/dashboard',      category: 'Dashboards',     keywords: ['dashboard', 'hod', 'department', 'overview'],                          roles: ['hod'] },
  { title: 'Department Analytics',   description: 'Attendance and leave stats',       href: '/hod/analytics',      category: 'Analytics',      keywords: ['analytics', 'stats', 'attendance', 'department', 'report'],            roles: ['hod'] },
  { title: 'Faculty List',           description: 'View department faculty',          href: '/hod/faculty',        category: 'Users',          keywords: ['faculty', 'staff', 'department', 'list'],                              roles: ['hod'] },

  // ── Principal ─────────────────────────────────────────────────────
  { title: 'Principal Dashboard',    description: 'Institution overview',             href: '/principal/dashboard',  category: 'Dashboards',   keywords: ['dashboard', 'principal', 'institution', 'overview', 'home'],           roles: ['principal', 'admin'] },
  { title: 'Institution Analytics',  description: 'Detailed analytics & reports',     href: '/principal/analytics',  category: 'Analytics',    keywords: ['analytics', 'reports', 'stats', 'institution', 'data', 'charts'],     roles: ['principal', 'admin'] },
  { title: 'Announcements',          description: 'Post campus announcements',         href: '/principal/announcements', category: 'Administration', keywords: ['announcement', 'notice', 'broadcast', 'news'],                 roles: ['principal', 'admin'] },
  { title: 'Principal Leave Approvals', description: 'Final leave approvals',         href: '/principal/leaves',     category: 'Leave',        keywords: ['leave', 'approval', 'final', 'approve', 'pending'],                   roles: ['principal', 'admin'] },
  { title: 'Security Logs',          description: 'Gate entry/exit records',          href: '/principal/security',   category: 'Security',     keywords: ['security', 'logs', 'gate', 'entry', 'exit', 'qr', 'violation'],       roles: ['principal', 'admin'] },

  // ── Security ──────────────────────────────────────────────────────
  { title: 'QR Scanner',             description: 'Scan student QR passes',           href: '/security/scanner',   category: 'Security',       keywords: ['scan', 'qr', 'scanner', 'gate', 'verify'],                            roles: ['security'] },
  { title: 'Security Dashboard',     description: 'Today\'s gate activity',           href: '/security/dashboard', category: 'Dashboards',     keywords: ['dashboard', 'security', 'gate', 'today'],                             roles: ['security'] },
  { title: 'Gate Logs',              description: 'Entry and exit history',            href: '/security/logs',      category: 'Security',       keywords: ['logs', 'gate', 'entry', 'exit', 'history', 'records'],                roles: ['security'] },

  // ── Admin ─────────────────────────────────────────────────────────
  { title: 'Admin Dashboard',        description: 'System overview',                  href: '/admin/dashboard',         category: 'Dashboards',     keywords: ['dashboard', 'admin', 'system', 'overview'],                     roles: ['admin'] },
  { title: 'User Management',        description: 'Activate / deactivate users',      href: '/admin/users',             category: 'Users',          keywords: ['users', 'manage', 'activate', 'deactivate', 'student', 'faculty', 'accounts'], roles: ['admin'] },
  { title: 'Mentor Assignments',     description: 'Assign students to mentors',       href: '/admin/mentor-assignments', category: 'Administration', keywords: ['mentor', 'assign', 'students', 'assignment', 'mentees'],        roles: ['admin'] },
  { title: 'Departments',            description: 'Manage departments & programs',    href: '/admin/departments',       category: 'Administration', keywords: ['department', 'departments', 'program', 'cse', 'ece', 'mech'],    roles: ['admin'] },
  { title: 'Audit Logs',             description: 'System activity trail',            href: '/admin/audit-logs',        category: 'Administration', keywords: ['audit', 'logs', 'activity', 'trail', 'history', 'system'],      roles: ['admin'] },

  // ── Shared ────────────────────────────────────────────────────────
  { title: 'Notifications',          description: 'View all notifications',           href: '/{role}/notifications', category: 'Administration', keywords: ['notification', 'notifications', 'alerts', 'bell'],                    roles: ['*'] },
  { title: 'My Profile',             description: 'View and edit your profile',        href: '/{role}/profile',       category: 'Administration', keywords: ['profile', 'my profile', 'account', 'settings'],                       roles: ['*'] },
  { title: 'Timetable',              description: 'View weekly schedule',              href: '/{role}/timetable',     category: 'Academic',       keywords: ['timetable', 'schedule', 'weekly', 'time', 'class'],                   roles: ['student', 'faculty'] },

  // ── Leave status shortcuts ────────────────────────────────────────
  { title: 'Pending Leaves',         description: 'All pending leave requests',       href: '/{role}/leaves',        category: 'Leave',          keywords: ['pending', 'pending leave', 'leaves pending'],                         roles: ['faculty', 'mentor', 'principal', 'admin'] },
  { title: 'Leave Requests',         description: 'All leave requests',               href: '/{role}/leaves',        category: 'Leave',          keywords: ['leave request', 'leave requests', 'leave'],                           roles: ['faculty', 'mentor', 'principal', 'admin'] },

  // ── Attendance shortcuts ──────────────────────────────────────────
  { title: 'Attendance Dashboard',   description: 'Attendance overview',              href: '/principal/analytics',  category: 'Attendance',     keywords: ['attendance dashboard', 'attendance analytics', 'attendance report', 'shortage', 'low attendance'], roles: ['principal', 'admin', 'hod'] },
  { title: 'Attendance Reports',     description: 'Detailed attendance reports',      href: '/hod/analytics',        category: 'Attendance',     keywords: ['attendance report', 'attendance reports', 'report'],                  roles: ['hod', 'principal', 'admin'] },
];

/** Match modules against a query for a given role */
export function matchModules(query: string, role: string): ModuleItem[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return ALL_MODULES
    .filter((m) =>
      (m.roles.includes('*') || m.roles.includes(role)) &&
      (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.keywords.some((k) => k.includes(q) || q.includes(k))
      )
    )
    .slice(0, 6);
}

/** Resolve `{role}` placeholder in href */
export function resolveHref(href: string, role: string): string {
  return href.replace('{role}', role);
}
