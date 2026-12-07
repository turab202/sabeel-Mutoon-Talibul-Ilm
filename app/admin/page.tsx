'use client';

import React from 'react';
import Link from 'next/link';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Megaphone,
  Settings,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function AdminOverviewPage() {
  const {
    batches,
    students,
    teachers,
    mutoon,
    applications,
    submissions,
    studentResults,
    examinations,
    announcements,
  } = useSabeel();

  const openApplications = applications.filter(
    (a) =>
      a.status === 'submitted' ||
      a.status === 'under_review' ||
      a.status === 'interview_scheduled'
  );

  const publishedResults = studentResults.filter((r) => r.status === 'published');
  const draftResults = studentResults.filter((r) => r.status === 'draft');
  const examGraded = publishedResults.filter((r) => r.examPassStatus !== 'not_applicable');
  const examPassed = examGraded.filter((r) => r.examPassStatus === 'pass').length;
  const passRate =
    examGraded.length > 0 ? Math.round((examPassed / examGraded.length) * 100) : 0;

  const pendingSubmissions = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'pending_review'
  ).length;

  const activeAnnouncements = announcements.filter((a) => !a.archived);

  const quickLinks = [
    { label: 'Batch Management', href: '/admin/batches', Icon: Layers },
    { label: 'Student Roster', href: '/admin/students', Icon: Users },
    { label: 'Teacher Management', href: '/admin/teachers', Icon: GraduationCap },
    { label: 'Admissions Queue', href: '/admin/registrations', Icon: UserPlus },
    { label: 'Mutoon Library', href: '/admin/mutoon', Icon: BookOpen },
    { label: 'Schedule Builder', href: '/admin/schedules', Icon: CalendarRange },
    { label: 'Weekly Recitals', href: '/admin/recitals', Icon: Video },
    { label: 'Examinations', href: '/admin/examinations', Icon: ClipboardCheck },
    { label: 'Results & Marksheets', href: '/admin/results', Icon: Award },
    { label: 'Reports & Analytics', href: '/admin/reports', Icon: BarChart3 },
    { label: 'Announcements', href: '/admin/announcements', Icon: Megaphone },
    { label: 'Scoring & Settings', href: '/admin/settings', Icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#737B75]">Sabeelun Najaah Platform Governance</p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Administrator Overview
            </h1>
            <p className="text-sm text-[#525D56]">
              Cohort oversight across independent Mutoon curricula, admissions, study schedules,
              audio review queues, examinations, and private results publication.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/batches"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] transition-colors"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Manage Batches</span>
            </Link>
            <Link
              href="/admin/results"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
              <span>Publish Results</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-[#E7E9E3]">
          <div>
            <p className="text-xs text-[#737B75]">Active Batches</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#173D35]">
              {batches.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Enrolled Students</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#202923]">
              {batches.reduce((acc, b) => acc + b.studentCount, 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Open Applications</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#B4690E]">
              {openApplications.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Pending Audio Reviews</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#3B5B6D]">
              {pendingSubmissions}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Exam Pass Rate</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#1E6B4B]">{passRate}%</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Cataloged Mutoon</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#202923]">
              {mutoon.length}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Operations Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickLinks.map((item) => {
          const Icon = item.Icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-3.5 hover:border-[#173D35]/40 hover:bg-[#FAF8F2] transition-colors flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-lg bg-[#F7F5ED] border border-[#E7E9E3] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
              </div>
              <span className="text-xs font-medium text-[#202923] leading-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Independent Batch Configurations"
            subtitle="Each batch maintains its own current text, completed Mutoon, time zone, and Weekly Thathbeet eligibility"
            action={
              <Link
                href="/admin/batches"
                className="text-xs font-medium text-[#173D35] hover:underline"
              >
                Manage All Batches
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {batches.map((batch) => {
              const teacher = teachers.find((t) => t.id === batch.leadTeacherId);
              const currentMatn = mutoon.find((m) => m.id === batch.currentMutoonId);
              return (
                <div
                  key={batch.id}
                  className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular text-[#737B75]">
                      {batch.code} · {batch.level} · {batch.timeZone}
                    </span>
                    <StatusBadge status={batch.status} />
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">{batch.name}</p>
                  <p className="text-xs text-[#525D56]">
                    Current Matn: <strong className="text-[#202923]">{currentMatn?.title ?? '—'}</strong> ·
                    Completed: {batch.completedMutoonIds.length}
                  </p>
                  <p className="text-xs text-[#737B75]">
                    Lead: {teacher?.fullName ?? 'Unassigned'} · Weekly Thathbeet:{' '}
                    {batch.weeklyThathbeetEnabled ? 'Enabled' : 'Paused (no completed Mutoon)'}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Recent Registration Applications"
              action={
                <Link
                  href="/admin/registrations"
                  className="text-xs font-medium text-[#173D35] hover:underline"
                >
                  Review Queue
                </Link>
              }
            />
            <div className="mt-4 divide-y divide-[#E7E9E3]">
              {applications.slice(0, 4).map((app) => (
                <div
                  key={app.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#202923] truncate">{app.fullName}</p>
                    <p className="text-xs text-[#737B75] font-mono-tabular">
                      {app.referenceCode} · {app.country}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-[#E7E9E3] text-xs text-[#737B75] flex items-center justify-between">
              <span>Tracked students: {students.length}</span>
              <span>Published results: {publishedResults.length} · Drafts: {draftResults.length}</span>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Active Notices & Exam Summary"
              action={
                <Link
                  href="/admin/announcements"
                  className="text-xs font-medium text-[#173D35] hover:underline"
                >
                  Manage Notices
                </Link>
              }
            />
            <div className="mt-4 space-y-3">
              {activeAnnouncements.slice(0, 3).map((ann) => (
                <div
                  key={ann.id}
                  className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#202923] truncate">{ann.title}</p>
                    <p className="text-xs text-[#737B75] mt-0.5">
                      {ann.publishedAt} · {ann.audience === 'all' ? 'All Batches' : ann.audience}
                    </p>
                  </div>
                  {ann.priority === 'important' && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#FDF8F0] border border-[#ECD5B4] text-[#B4690E] shrink-0">
                      Pinned
                    </span>
                  )}
                </div>
              ))}
              <div className="pt-2 border-t border-[#E7E9E3] flex items-center justify-between text-xs text-[#737B75]">
                <span>Scheduled / Active Exams: {examinations.length}</span>
                <span>Teachers: {teachers.length}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
