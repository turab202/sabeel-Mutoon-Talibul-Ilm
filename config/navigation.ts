import { UserRole } from '@/types/domain';

export interface NavItem {
  label: string;
  href: string;
  iconName: string;
  section?: string;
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
    { label: 'Overview', href: '/student', iconName: 'LayoutDashboard', section: 'Core' },
    { label: 'My Batch', href: '/student/batch', iconName: 'Users', section: 'Core' },
    { label: 'My Courses', href: '/student/courses', iconName: 'BookOpen', section: 'Curriculum' },
    { label: 'Mutoon / Books', href: '/student/mutoon', iconName: 'Library', section: 'Curriculum' },
    { label: 'Learning Materials', href: '/student/materials', iconName: 'FileText', section: 'Curriculum' },
    { label: 'Study Schedule', href: '/student/schedule', iconName: 'CalendarDays', section: 'Curriculum' },
    { label: 'Daily Thathbeet', href: '/student/daily-thathbeet', iconName: 'Repeat', section: 'Memorization' },
    { label: 'New Memorization', href: '/student/new-memorization', iconName: 'Mic', section: 'Memorization' },
    { label: 'Weekly Thathbeet', href: '/student/weekly-thathbeet', iconName: 'Layers', section: 'Memorization' },
    { label: 'Audio Submissions', href: '/student/submissions', iconName: 'UploadCloud', section: 'Submissions' },
    { label: 'Submission History', href: '/student/history', iconName: 'History', section: 'Submissions' },
    { label: 'Weekly Group Recitals', href: '/student/recitals', iconName: 'Video', section: 'Assessments' },
    { label: 'Examinations', href: '/student/examinations', iconName: 'ClipboardCheck', section: 'Assessments' },
    { label: 'My Results', href: '/student/results', iconName: 'Award', section: 'Assessments' },
    { label: 'Weekly Results', href: '/student/weekly-results', iconName: 'TrendingUp', section: 'Assessments' },
    { label: 'Announcements', href: '/student/announcements', iconName: 'Megaphone', section: 'Updates' },
    { label: 'Notifications', href: '/student/notifications', iconName: 'Bell', section: 'Updates' },
    { label: 'Profile & Settings', href: '/student/settings', iconName: 'Settings', section: 'Account' },
  ],
  teacher: [
    { label: 'Teacher Dashboard', href: '/teacher', iconName: 'LayoutDashboard', section: 'Overview' },
    { label: 'Assigned Batches', href: '/teacher/batches', iconName: 'Layers', section: 'Teaching' },
    { label: 'Students', href: '/teacher/students', iconName: 'Users', section: 'Teaching' },
    { label: 'Student Progress', href: '/teacher/progress', iconName: 'BarChart3', section: 'Teaching' },
    { label: 'Daily Submissions', href: '/teacher/daily-submissions', iconName: 'Repeat', section: 'Review Queue' },
    { label: 'New Memorization', href: '/teacher/new-memorization', iconName: 'Mic', section: 'Review Queue' },
    { label: 'Weekly Thathbeet', href: '/teacher/weekly-thathbeet', iconName: 'BookCheck', section: 'Review Queue' },
    { label: 'Audio Review', href: '/teacher/audio-review', iconName: 'Headphones', section: 'Review Queue' },
    { label: 'Feedback & Corrections', href: '/teacher/feedback', iconName: 'MessageSquareText', section: 'Review Queue' },
    { label: 'Assignment Management', href: '/teacher/assignments', iconName: 'ListChecks', section: 'Planning' },
    { label: 'Weekly Portions', href: '/teacher/materials', iconName: 'BookOpen', section: 'Planning' },
    { label: 'Study Schedules', href: '/teacher/schedules', iconName: 'CalendarDays', section: 'Planning' },
    { label: 'Recital Management', href: '/teacher/recitals', iconName: 'Video', section: 'Live & Exams' },
    { label: 'Attendance', href: '/teacher/attendance', iconName: 'UserCheck', section: 'Live & Exams' },
    { label: 'Examinations', href: '/teacher/examinations', iconName: 'ClipboardCheck', section: 'Live & Exams' },
    { label: 'Results Management', href: '/teacher/results', iconName: 'Award', section: 'Live & Exams' },
    { label: 'Weekly Results', href: '/teacher/weekly-results', iconName: 'TrendingUp', section: 'Live & Exams' },
    { label: 'Announcements', href: '/teacher/announcements', iconName: 'Megaphone', section: 'Communication' },
  ],
  admin: [
    { label: 'Admin Overview', href: '/admin', iconName: 'LayoutDashboard', section: 'Overview' },
    { label: 'Batch Management', href: '/admin/batches', iconName: 'Layers', section: 'Organization' },
    { label: 'Student Management', href: '/admin/students', iconName: 'Users', section: 'Organization' },
    { label: 'Teacher Management', href: '/admin/teachers', iconName: 'GraduationCap', section: 'Organization' },
    { label: 'Registration Applications', href: '/admin/registrations', iconName: 'UserPlus', section: 'Organization' },
    { label: 'Course Management', href: '/admin/courses', iconName: 'BookOpen', section: 'Curriculum' },
    { label: 'Mutoon Management', href: '/admin/mutoon', iconName: 'Library', section: 'Curriculum' },
    { label: 'Lessons & Materials', href: '/admin/materials', iconName: 'FileText', section: 'Curriculum' },
    { label: 'Study Schedule Builder', href: '/admin/schedules', iconName: 'CalendarRange', section: 'Curriculum' },
    { label: 'Assignment Management', href: '/admin/assignments', iconName: 'ListChecks', section: 'Operations' },
    { label: 'Submission Monitoring', href: '/admin/submissions', iconName: 'AudioLines', section: 'Operations' },
    { label: 'Weekly Recitals', href: '/admin/recitals', iconName: 'Video', section: 'Operations' },
    { label: 'Examinations', href: '/admin/examinations', iconName: 'ClipboardCheck', section: 'Operations' },
    { label: 'Results Management', href: '/admin/results', iconName: 'Award', section: 'Results & Reporting' },
    { label: 'Weekly Results', href: '/admin/weekly-results', iconName: 'TrendingUp', section: 'Results & Reporting' },
    { label: 'Reports & Analytics', href: '/admin/reports', iconName: 'BarChart3', section: 'Results & Reporting' },
    { label: 'Announcements', href: '/admin/announcements', iconName: 'Megaphone', section: 'Governance' },
    { label: 'Notifications', href: '/admin/notifications', iconName: 'Bell', section: 'Governance' },
    { label: 'Platform Settings', href: '/admin/settings', iconName: 'Settings', section: 'Governance' },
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
    label: 'Teacher / Reviewer',
    homeHref: '/teacher',
    description: 'Assigned batches, audio submission review, corrections, recitals, and attendance.',
    defaultUser: 'Ustadh Tariq Al-Harbi',
  },
  admin: {
    label: 'Administrator',
    homeHref: '/admin',
    description: 'Batch configuration, curriculum hierarchy, admissions, schedules, and reporting.',
    defaultUser: 'Ibrahim Al-Qasimi',
  },
};
