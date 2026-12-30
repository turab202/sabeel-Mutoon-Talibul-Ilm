import { UserRole } from '@/types/domain';

export interface NavItem {
  label: string;
  href: string;
  iconName: string;
  section?: string;
}

export interface MobileNavItem {
  label: string;
  href: string;
}

export const PUBLIC_NAV_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Methodology', href: '/methodology' },
  { label: 'Courses', href: '/courses' },
  { label: 'Application Status', href: '/status' },
  { label: 'Sign In', href: '/login' },
] as const;

export const WORKSPACE_NAVIGATION: Record<UserRole, NavItem[]> = {
  student: [
    { label: 'Overview', href: '/student', iconName: 'LayoutDashboard', section: 'Overview' },
    { label: 'My Batch', href: '/student/batch', iconName: 'Users', section: 'My Learning' },
    { label: 'Courses', href: '/student/courses', iconName: 'BookOpen', section: 'My Learning' },
    { label: 'Mutoon', href: '/student/mutoon', iconName: 'Library', section: 'My Learning' },
    { label: 'Materials', href: '/student/materials', iconName: 'FileText', section: 'My Learning' },
    { label: 'Schedule', href: '/student/schedule', iconName: 'CalendarDays', section: 'My Learning' },
    { label: 'Daily Thathbeet', href: '/student/daily-thathbeet', iconName: 'Repeat', section: 'Memorization' },
    { label: 'New Memorization', href: '/student/new-memorization', iconName: 'Mic', section: 'Memorization' },
    { label: 'Weekly Thathbeet', href: '/student/weekly-thathbeet', iconName: 'Layers', section: 'Memorization' },
    { label: 'My Submissions', href: '/student/submissions', iconName: 'UploadCloud', section: 'Memorization' },
    { label: 'Submission History', href: '/student/history', iconName: 'History', section: 'Memorization' },
    { label: 'Weekly Recitals', href: '/student/recitals', iconName: 'Video', section: 'Live & Assessments' },
    { label: 'Examinations', href: '/student/examinations', iconName: 'ClipboardCheck', section: 'Live & Assessments' },
    { label: 'Results', href: '/student/results', iconName: 'Award', section: 'Live & Assessments' },
    { label: 'Weekly Results', href: '/student/weekly-results', iconName: 'TrendingUp', section: 'Live & Assessments' },
    { label: 'My Certificates', href: '/student/certificates', iconName: 'Award', section: 'Live & Assessments' },
    { label: 'Announcements', href: '/student/announcements', iconName: 'Megaphone', section: 'Updates' },
    { label: 'Notifications', href: '/student/notifications', iconName: 'Bell', section: 'Updates' },
    { label: 'Settings', href: '/student/settings', iconName: 'Settings', section: 'My Account' },
  ],
  teacher: [
    { label: 'Overview', href: '/teacher', iconName: 'LayoutDashboard', section: 'Overview' },
    { label: 'Batches', href: '/teacher/batches', iconName: 'Layers', section: 'My Batches' },
    { label: 'Students', href: '/teacher/students', iconName: 'Users', section: 'My Batches' },
    { label: 'Progress', href: '/teacher/progress', iconName: 'BarChart3', section: 'My Batches' },
    { label: 'Weekly Materials & Assignments', href: '/teacher/materials', iconName: 'BookOpen', section: 'Plan the Week' },
    { label: 'Schedules', href: '/teacher/schedules', iconName: 'CalendarDays', section: 'Plan the Week' },
    { label: 'Recital Sessions', href: '/teacher/recitals', iconName: 'Video', section: 'Live Recitals' },
    { label: 'Attendance & Recital Observations', href: '/teacher/attendance', iconName: 'UserCheck', section: 'Live Recitals' },
    { label: 'Daily Thathbeet Participation', href: '/teacher/daily-submissions', iconName: 'Repeat', section: 'Participation Tracking' },
    { label: 'New Memorization Participation', href: '/teacher/new-memorization', iconName: 'Mic', section: 'Participation Tracking' },
    { label: 'Weekly Thathbeet Participation', href: '/teacher/weekly-thathbeet', iconName: 'BookCheck', section: 'Participation Tracking' },
    { label: 'Examinations', href: '/teacher/examinations', iconName: 'ClipboardCheck', section: 'Assessments' },
    { label: 'Results', href: '/teacher/results', iconName: 'Award', section: 'Assessments' },
    { label: 'Weekly Results', href: '/teacher/weekly-results', iconName: 'TrendingUp', section: 'Assessments' },
    { label: 'Announcements', href: '/teacher/announcements', iconName: 'Megaphone', section: 'Communications' },
    { label: 'Legacy Audio Review', href: '/teacher/audio-review', iconName: 'Headphones', section: 'Legacy Tools (Coordination Pending)' },
    { label: 'Legacy Audio Feedback', href: '/teacher/feedback', iconName: 'MessageSquareText', section: 'Legacy Tools (Coordination Pending)' },
    { label: 'Settings', href: '/teacher/settings', iconName: 'Settings', section: 'My Account' },
  ],
  admin: [
    { label: 'Overview', href: '/admin', iconName: 'LayoutDashboard', section: 'Overview' },
    { label: 'Registration Forms', href: '/admin/registration-forms', iconName: 'ClipboardList', section: 'Admissions & People' },
    { label: 'Applications & Waitlist', href: '/admin/registrations', iconName: 'UserPlus', section: 'Admissions & People' },
    { label: 'Students', href: '/admin/students', iconName: 'Users', section: 'Admissions & People' },
    { label: 'Teachers', href: '/admin/teachers', iconName: 'GraduationCap', section: 'Admissions & People' },
    { label: 'Batches', href: '/admin/batches', iconName: 'Layers', section: 'Batches & Curriculum' },
    { label: 'Mutoon', href: '/admin/mutoon', iconName: 'Library', section: 'Batches & Curriculum' },
    { label: 'Materials & Assignments', href: '/admin/materials', iconName: 'FileText', section: 'Batches & Curriculum' },
    { label: 'Schedules', href: '/admin/schedules', iconName: 'CalendarRange', section: 'Batches & Curriculum' },
    { label: 'Participation Tracking', href: '/admin/submissions', iconName: 'AudioLines', section: 'Teaching Operations' },
    { label: 'Recitals', href: '/admin/recitals', iconName: 'Video', section: 'Teaching Operations' },
    { label: 'Examinations', href: '/admin/examinations', iconName: 'ClipboardCheck', section: 'Teaching Operations' },
    { label: 'Results Management', href: '/admin/results', iconName: 'Award', section: 'Results & Reporting' },
    { label: 'Weekly Results', href: '/admin/weekly-results', iconName: 'TrendingUp', section: 'Results & Reporting' },
    { label: 'Certificates', href: '/admin/certificates', iconName: 'Award', section: 'Results & Reporting' },
    { label: 'Reports & Analytics', href: '/admin/reports', iconName: 'BarChart3', section: 'Results & Reporting' },
    { label: 'Announcements', href: '/admin/announcements', iconName: 'Megaphone', section: 'Communications & Settings' },
    { label: 'Notifications', href: '/admin/notifications', iconName: 'Bell', section: 'Communications & Settings' },
    { label: 'Account Settings', href: '/admin/account', iconName: 'KeyRound', section: 'Communications & Settings' },
    { label: 'Admin Permissions', href: '/admin/permissions', iconName: 'Shield', section: 'Communications & Settings' },
    { label: 'Settings', href: '/admin/settings', iconName: 'Settings', section: 'Communications & Settings' },
  ],
};

export const MOBILE_PRIMARY_NAVIGATION: Record<UserRole, MobileNavItem[]> = {
  student: [
    { label: 'Home', href: '/student' },
    { label: 'Materials', href: '/student/materials' },
    { label: 'Memorize', href: '/student/new-memorization' },
    { label: 'Recitals', href: '/student/recitals' },
  ],
  teacher: [
    { label: 'Home', href: '/teacher' },
    { label: 'Batches', href: '/teacher/batches' },
    { label: 'Schedules', href: '/teacher/schedules' },
    { label: 'Recitals', href: '/teacher/recitals' },
  ],
  admin: [
    { label: 'Home', href: '/admin' },
    { label: 'Applications', href: '/admin/registrations' },
    { label: 'Batches', href: '/admin/batches' },
    { label: 'Reports', href: '/admin/reports' },
  ],
};

export const ROLE_META: Record<
  UserRole,
  { label: string; homeHref: string; description: string; defaultUser: string }
> = {
  student: {
    label: 'Student',
    homeHref: '/student',
    description: 'Memorization assignments, study materials, audio recording, recitals, and exams.',
    defaultUser: 'Abdullah Al-Mansoor',
  },
  teacher: {
    label: 'Teacher',
    homeHref: '/teacher',
    description: 'Assigned batches, weekly planning, student participation, recitals, and assessments.',
    defaultUser: 'Ustadh Tariq Al-Harbi',
  },
  admin: {
    label: 'Administrator',
    homeHref: '/admin',
    description: 'Batch configuration, curriculum hierarchy, admissions, schedules, and reporting.',
    defaultUser: 'Ibrahim Al-Qasimi',
  },
};
