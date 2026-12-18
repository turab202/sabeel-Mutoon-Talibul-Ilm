'use client';

import React, { useState } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { downloadLinesAsPdf } from '@/lib/pdfExport';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminReports } from '@/hooks/admin/useAdminReports';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode component ───────────────────────────────────────────────────────
function RealAdminReportsPage() {
  const reportsQ = useAdminReports();

  if (reportsQ.isLoading) return <QuerySkeleton text="جارٍ تحميل التقارير…" />;
  if (reportsQ.error)
    return <QueryError error={reportsQ.error} onRetry={() => void reportsQ.refetch()} />;

  const data = reportsQ.data!;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Academic Reporting · Cross-Cohort Performance</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Reports &amp; Academic Analytics
          </h1>
          <p className="text-sm text-[#525D56]">
            Review batch completion rates, submission review velocity, recital attendance, and
            combined exam pass performance across Sabeelun Najaah.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Program Overview" subtitle="Platform totals" />
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Students</span>
              <span className="font-mono-tabular font-semibold text-[#202923]">{data.totalStudents}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Teachers</span>
              <span className="font-mono-tabular font-semibold text-[#202923]">{data.totalTeachers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Batches</span>
              <span className="font-mono-tabular font-semibold text-[#202923]">{data.totalBatches}</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Submission Rates" subtitle="Per batch" />
          <div className="mt-4 space-y-2 text-sm">
            {data.submissionRates.length === 0 ? (
              <p className="text-xs text-[#737B75]">No submission data yet.</p>
            ) : (
              data.submissionRates.map((r) => (
                <div key={r.batchId} className="flex items-center justify-between">
                  <span className="text-[#525D56]">{r.batchCode}</span>
                  <span className="font-mono-tabular font-semibold text-[#1E6B4B]">{r.rate}%</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Exam Pass Rates" subtitle="Per examination" />
          <div className="mt-4 space-y-2 text-sm">
            {data.examPassRates.length === 0 ? (
              <p className="text-xs text-[#737B75]">No graded exams yet.</p>
            ) : (
              data.examPassRates.map((r) => (
                <div key={r.examinationId} className="flex items-center justify-between gap-2">
                  <span className="text-[#525D56] truncate max-w-[140px]" title={r.title}>{r.title}</span>
                  <span className="font-mono-tabular font-semibold text-[#173D35] shrink-0">{r.passRate}%</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#202923]">Recital Participation Rates</h2>
          <p className="mt-1 text-sm text-[#737B75]">Per-batch live recital attendance</p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#E7E9E3] bg-[#FFFFFF]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF8F2] border-b border-[#E7E9E3] text-xs font-medium text-[#737B75]">
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3 text-right">Participation Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E9E3]">
              {data.recitalParticipationRates.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-xs text-[#737B75]">
                    No recital data yet.
                  </td>
                </tr>
              ) : (
                data.recitalParticipationRates.map((r) => (
                  <tr key={r.batchId} className="hover:bg-[#FAF8F2]/60">
                    <td className="px-4 py-3 font-medium text-[#202923]">{r.batchCode}</td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[#173D35]">
                      {r.rate}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ── Mock-mode component (unchanged) ──────────────────────────────────────────
function MockAdminReportsPage() {
  const {
    batches,
    students,
    submissions,
    studentResults,
    recitalSessions,
    applications,
  } = useSabeel();

  const [notice, setNotice] = useState<string | null>(null);

  const acceptedSubs = submissions.filter((s) => s.status === 'accepted').length;
  const pendingSubs = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'pending_review'
  ).length;

  const examGraded = studentResults.filter((r) => r.examPassStatus !== 'not_applicable');
  const examPassed = examGraded.filter((r) => r.examPassStatus === 'pass').length;
  const examFailed = examGraded.filter((r) => r.examPassStatus === 'fail').length;
  const passRate =
    examGraded.length > 0 ? Math.round((examPassed / examGraded.length) * 100) : 0;

  const attendedRecitals = recitalSessions.filter(
    (r) => r.participationStatus === 'attended'
  ).length;

  const handleExportProgramReport = () => {
    const lines: string[] = [
      `Total Batches: ${batches.length} | Tracked Students: ${students.length} | Applications: ${applications.length}`,
      `Audio Submissions: ${submissions.length} (Accepted: ${acceptedSubs}, Pending: ${pendingSubs})`,
      `Exam Evaluations: ${examGraded.length} (Passed >=70%: ${examPassed}, Did Not Pass: ${examFailed}, Rate: ${passRate}%)`,
      `Live Recitals: ${recitalSessions.length} total sessions (${attendedRecitals} attended)`,
      '------------------------------------------------------------------------------------------------',
      ...batches.map((b) => {
        const bResults = studentResults.filter((r) => r.batchId === b.id);
        const bSubs = submissions.filter((s) => s.batchId === b.id);
        const bAvg =
          bResults.length > 0
            ? Math.round(
                bResults.reduce(
                  (acc, r) => acc + (r.totalMarks / (r.maxTotalMarks || 1)) * 100,
                  0
                ) / bResults.length
              )
            : 0;
        return `${b.code} | ${b.name.padEnd(34).slice(0, 34)} | Students: ${String(b.studentCount).padEnd(3)} | Subs: ${String(bSubs.length).padEnd(3)} | Avg Score: ${bAvg}%`;
      }),
    ];

    downloadLinesAsPdf({
      filename: 'Sabeelun-Najaah-Program-Report.pdf',
      title: 'Sabeelun Najaah — Program Analytics & Academic Report',
      subtitle: 'Administrative Summary Across All Active Cohorts',
      lines,
    });
    setNotice('Downloaded Sabeelun Najaah Program Analytics PDF report.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Academic Reporting · Cross-Cohort Performance
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Reports &amp; Academic Analytics
          </h1>
          <p className="text-sm text-[#525D56]">
            Review batch completion rates, submission review velocity, recital attendance, and
            70% combined exam pass performance across Sabeelun Najaah.
          </p>
        </div>

        <Button size="sm" onClick={handleExportProgramReport}>
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export Program Report PDF</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Audio Review Throughput" subtitle={`${submissions.length} submissions`} />
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Accepted</span>
              <span className="font-mono-tabular font-semibold text-[#1E6B4B]">{acceptedSubs}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Pending Teacher Review</span>
              <span className="font-mono-tabular font-semibold text-[#3B5B6D]">{pendingSubs}</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Exam Qualification Summary" subtitle="Combined Written + Oral Rule" />
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Graded Exam Records</span>
              <span className="font-mono-tabular font-semibold text-[#202923]">
                {examGraded.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Passed Threshold</span>
              <span className="font-mono-tabular font-semibold text-[#1E6B4B]">{examPassed}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Did Not Pass / Retake</span>
              <span className="font-mono-tabular font-semibold text-[#B42318]">{examFailed}</span>
            </div>
            <div className="pt-2 border-t border-[#E7E9E3] flex items-center justify-between text-xs">
              <span className="text-[#737B75]">Overall Pass Rate</span>
              <span className="font-mono-tabular font-semibold text-[#173D35]">{passRate}%</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Live Recital Participation" subtitle="Weekly Zoom Circles" />
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Tracked Recital Sessions</span>
              <span className="font-mono-tabular font-semibold text-[#202923]">
                {recitalSessions.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Attended</span>
              <span className="font-mono-tabular font-semibold text-[#1E6B4B]">
                {attendedRecitals}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D56]">Open Admissions Queue</span>
              <span className="font-mono-tabular font-semibold text-[#173D35]">
                {applications.length}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#202923]">Per-Batch Performance Breakdown</h2>
          <p className="mt-1 text-sm text-[#737B75]">
            Submission progress, published marksheets, and batch-specific Weekly Thathbeet status
          </p>
        </div>

        <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3] xl:hidden">
          {batches.map((batch) => {
            const batchSubmissions = submissions.filter((submission) => submission.batchId === batch.id);
            const batchResults = studentResults.filter(
              (result) => result.batchId === batch.id && result.status === 'published'
            );
            return (
              <article key={batch.id} className="space-y-2 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#202923]">{batch.name}</p>
                    <p className="text-xs font-mono-tabular text-[#737B75]">
                      {batch.code} · {batch.level}
                    </p>
                  </div>
                  <StatusBadge status={batch.status} />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <p className="text-[#737B75]">Students <span className="font-mono-tabular font-medium text-[#202923]">{batch.studentCount}</span></p>
                  <p className="text-[#737B75]">Submissions <span className="font-mono-tabular font-medium text-[#202923]">{batchSubmissions.length}</span></p>
                  <p className="text-[#737B75]">Published results <span className="font-mono-tabular font-medium text-[#202923]">{batchResults.length}</span></p>
                  <p className="text-[#737B75]">Weekly Thathbeet <span className="font-medium text-[#202923]">{batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0 ? 'Assigned' : 'Not applicable'}</span></p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] xl:block">
          <table className="w-full min-w-max border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF8F2] border-b border-[#E7E9E3] text-xs font-medium text-[#737B75]">
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Students</th>
                <th className="px-4 py-3 text-right">Submissions</th>
                <th className="px-4 py-3 text-right">Published Results</th>
                <th className="px-4 py-3 text-right">Weekly Thathbeet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E9E3]">
              {batches.map((batch) => {
                const batchSubmissions = submissions.filter((submission) => submission.batchId === batch.id);
                const batchResults = studentResults.filter(
                  (result) => result.batchId === batch.id && result.status === 'published'
                );
                return (
                  <tr key={batch.id} className="hover:bg-[#FAF8F2]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#202923]">{batch.name}</p>
                      <p className="text-xs font-mono-tabular text-[#737B75]">
                        {batch.code} · {batch.level}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={batch.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular">{batch.studentCount}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular">{batchSubmissions.length}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular">{batchResults.length}</td>
                    <td className="px-4 py-3.5 text-right text-xs">
                      {batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0 ? 'Assigned' : 'Not applicable'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminReportsPage() {
  if (!isMock) return <RealAdminReportsPage />;
  return <MockAdminReportsPage />;
}
