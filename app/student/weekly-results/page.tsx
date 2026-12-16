'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Lock, TrendingUp } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardHeader } from '@/components/ui/Card';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentProfile } from '@/hooks/student/useStudentProfile';
import { useStudentWeeklyResults } from '@/hooks/student/useStudentWeeklyResults';
import { num, type ApiWeeklyResultRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

interface WeeklyView {
  id: string;
  mutoonTitle: string;
  weekNumber: number;
  weekLabel: string;
  publishedAt: string | null;
  dailyThathbeetScore: number;
  dailyThathbeetMax: number;
  newMemorizationScore: number;
  newMemorizationMax: number;
  weeklyThathbeetScore: number | null;
  weeklyThathbeetMax: number | null;
  liveRecitalScore: number;
  liveRecitalMax: number;
  recitalAttended: boolean;
  weeklyTotal: number;
  weeklyMax: number;
  teacherFeedback: string;
}

function toWeeklyView(row: ApiWeeklyResultRow): WeeklyView {
  return {
    id: row.id,
    mutoonTitle: row.mutoonTitle,
    weekNumber: row.weekNumber,
    weekLabel: row.weekLabel,
    publishedAt: row.publishedAt,
    dailyThathbeetScore: num(row.dailyThathbeetScore),
    dailyThathbeetMax: num(row.dailyThathbeetMax),
    newMemorizationScore: num(row.newMemorizationScore),
    newMemorizationMax: num(row.newMemorizationMax),
    weeklyThathbeetScore: row.weeklyThathbeetScore === null ? null : num(row.weeklyThathbeetScore),
    weeklyThathbeetMax: row.weeklyThathbeetMax === null ? null : num(row.weeklyThathbeetMax),
    liveRecitalScore: num(row.liveRecitalScore),
    liveRecitalMax: num(row.liveRecitalMax),
    recitalAttended: row.recitalAttended,
    weeklyTotal: num(row.weeklyTotal),
    weeklyMax: num(row.weeklyMax),
    teacherFeedback: row.teacherFeedback,
  };
}

function WeeklyResultsBody({
  weeks,
  headerMeta,
}: {
  weeks: WeeklyView[];
  headerMeta: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeWeek = weeks.find((w) => w.id === selectedId) ?? weeks[0] ?? null;

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-[#737B75]">
          <Lock className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
          <span>Private Weekly Performance · {headerMeta}</span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Results</h1>
        <p className="text-sm text-[#525D56]">
          Chronological weekly marks for Daily Thathbeet, New Memorization, conditional Weekly
          Thathbeet, and Live Recital participation. Weekly evaluations are tracked separately from
          final module examinations.
        </p>
      </header>

      {weeks.length === 0 ? (
        <EmptyState
          title="No weekly results published yet"
          description="Weekly memorization and recital evaluations will appear here once published by your teacher."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Chronological Week Selector */}
          <div className="lg:col-span-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-[#737B75] px-1">
              Published Weeks ({weeks.length})
            </h2>
            {weeks.map((w) => {
              const isSelected = activeWeek?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedId(w.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                      : 'bg-[#FFFFFF] text-[#202923] border-[#E7E9E3] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs opacity-85">
                    <span className="font-mono-tabular">Week {w.weekNumber}</span>
                    <span>{w.publishedAt}</span>
                  </div>
                  <p className="text-sm font-semibold mt-1">{w.weekLabel}</p>
                  <p className="text-xs opacity-85 mt-1 font-mono-tabular">
                    Weekly Total: {w.weeklyTotal} / {w.weeklyMax}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Week Breakdown */}
          {activeWeek && (
            <div className="lg:col-span-8">
              <section className="border-y border-[#E7E9E3] py-4">
                <CardHeader
                  title={activeWeek.weekLabel}
                  subtitle={`${activeWeek.mutoonTitle} · Published ${activeWeek.publishedAt ?? '—'}`}
                  action={
                    <div className="text-right">
                      <p className="text-xs text-[#737B75]">Weekly Score</p>
                      <p className="text-lg font-semibold font-mono-tabular text-[#173D35]">
                        {activeWeek.weeklyTotal} / {activeWeek.weeklyMax}
                      </p>
                    </div>
                  }
                />

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
                    <p className="text-xs text-[#737B75]">Daily Thathbeet</p>
                    <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
                      {activeWeek.dailyThathbeetScore} / {activeWeek.dailyThathbeetMax}
                    </p>
                  </div>

                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
                    <p className="text-xs text-[#737B75]">New Memorization</p>
                    <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
                      {activeWeek.newMemorizationScore} / {activeWeek.newMemorizationMax}
                    </p>
                  </div>

                  {activeWeek.weeklyThathbeetScore !== null &&
                    activeWeek.weeklyThathbeetMax !== null && (
                      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
                        <p className="text-xs text-[#737B75]">
                          Weekly Thathbeet (Completed Matn)
                        </p>
                        <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
                          {activeWeek.weeklyThathbeetScore} / {activeWeek.weeklyThathbeetMax}
                        </p>
                      </div>
                    )}

                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
                    <p className="text-xs text-[#737B75]">Live Recital</p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
                        {activeWeek.liveRecitalScore} / {activeWeek.liveRecitalMax}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs text-[#1E6B4B] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {activeWeek.recitalAttended ? 'Attended' : 'Missed'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#173D35] inline-flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Recital Notes</span>
                  </p>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    {activeWeek.teacherFeedback}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E7E9E3] flex items-center gap-2 text-xs text-[#737B75]">
                  <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Weekly evaluations measure ongoing study rhythm; final module certification is
                    recorded separately under My Results.
                  </span>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudentWeeklyResultsPage() {
  const { activeStudent, activeStudentBatch, weeklyResults } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const profileQ = useStudentProfile({ enabled: !isMock });
  const weeklyResultsQ = useStudentWeeklyResults({ enabled: !isMock });

  const myWeeklyResults = useMemo(
    () => workspaceService.getPrivateStudentWeeklyResults(weeklyResults, activeStudent.id),
    [weeklyResults, activeStudent.id]
  );

  if (!isMock) {
    const realError = batchQ.error ?? profileQ.error ?? weeklyResultsQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void weeklyResultsQ.refetch()} />;
    }
    if (batchQ.isLoading || profileQ.isLoading || weeklyResultsQ.isLoading) {
      return <QuerySkeleton text="Loading your weekly results…" />;
    }
    return (
      <WeeklyResultsBody
        weeks={(weeklyResultsQ.data ?? []).map(toWeeklyView)}
        headerMeta={`${batchQ.data?.code ?? ''} · ${profileQ.data?.fullName ?? 'Student'}`}
      />
    );
  }

  return (
    <WeeklyResultsBody
      weeks={myWeeklyResults.map((w) => ({
        id: w.id,
        mutoonTitle: w.mutoonTitle,
        weekNumber: w.weekNumber,
        weekLabel: w.weekLabel,
        publishedAt: w.publishedAt,
        dailyThathbeetScore: w.dailyThathbeetScore,
        dailyThathbeetMax: w.dailyThathbeetMax,
        newMemorizationScore: w.newMemorizationScore,
        newMemorizationMax: w.newMemorizationMax,
        weeklyThathbeetScore: w.weeklyThathbeetScore,
        weeklyThathbeetMax: w.weeklyThathbeetMax,
        liveRecitalScore: w.liveRecitalScore,
        liveRecitalMax: w.liveRecitalMax,
        recitalAttended: w.recitalAttended,
        weeklyTotal: w.weeklyTotal,
        weeklyMax: w.weeklyMax,
        teacherFeedback: w.teacherFeedback,
      }))}
      headerMeta={`${activeStudentBatch.code} · ${activeStudent.fullName}`}
    />
  );
}
