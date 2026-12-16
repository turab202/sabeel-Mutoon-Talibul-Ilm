'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentMutoon } from '@/hooks/student/useStudentMutoon';
import type { ApiMutoonRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealMutoonList({
  batchCode,
  current,
  completed,
}: {
  batchCode: string;
  current: ApiMutoonRow | null;
  completed: (ApiMutoonRow & { completedAt: string })[];
}) {
  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Classical Texts · {batchCode}</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Mutoon &amp; Study Texts
        </h1>
        <p className="text-sm text-[#525D56]">
          Your cohort&apos;s active and completed Mutoon texts as recorded by your teachers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {current && (
          <Card>
            <CardHeader
              title={current.title}
              subtitle={`${current.discipline} · ${current.level} · ${current.totalSections} sections`}
              action={
                <span className="text-xs font-medium text-[#173D35]">
                  Current Cohort Text
                </span>
              }
            />

            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs text-[#737B75]">Author: {current.author}</p>
                <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35]">
                  {current.arabicTitle}
                </p>
              </div>

              <p className="text-sm text-[#525D56] leading-relaxed">{current.summary}</p>

              {current.sampleArabicExcerpt && (
                <ArabicTextBlock
                  text={current.sampleArabicExcerpt}
                  sourceLabel={current.arabicAuthor}
                  size="sm"
                />
              )}

              <div className="pt-1 flex justify-end">
                <Link
                  href="/student/materials"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Lessons &amp; Audio</span>
                </Link>
              </div>
            </div>
          </Card>
        )}

        {completed.map((book) => (
          <Card key={book.id}>
            <CardHeader
              title={book.title}
              subtitle={`${book.discipline} · ${book.level} · ${book.totalSections} sections`}
              action={
                <span className="text-xs font-medium text-[#1E6B4B] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Completed {book.completedAt.slice(0, 10)}</span>
                </span>
              }
            />

            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs text-[#737B75]">Author: {book.author}</p>
                <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35]">
                  {book.arabicTitle}
                </p>
              </div>

              <p className="text-sm text-[#525D56] leading-relaxed">{book.summary}</p>

              {book.sampleArabicExcerpt && (
                <ArabicTextBlock
                  text={book.sampleArabicExcerpt}
                  sourceLabel={book.arabicAuthor}
                  size="sm"
                />
              )}

              <div className="pt-1 flex justify-end">
                <Link
                  href="/student/weekly-thathbeet"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Revise via Weekly Thathbeet</span>
                </Link>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {!current && completed.length === 0 && (
        <p className="text-sm text-[#737B75]">
          No Mutoon progression has been recorded for your batch yet.
        </p>
      )}
    </div>
  );
}

export default function StudentMutoonPage() {
  const { activeStudentBatch, mutoon } = useSabeel();
  const [filter, setFilter] = useState<'batch' | 'all'>('batch');

  const batchQ = useStudentBatch({ enabled: !isMock });
  const mutoonQ = useStudentMutoon({ enabled: !isMock });

  const batchBooks = useMemo(() => {
    const ids = new Set([
      activeStudentBatch.currentMutoonId,
      ...activeStudentBatch.completedMutoonIds,
    ]);
    return mutoon.filter((m) => ids.has(m.id));
  }, [activeStudentBatch, mutoon]);

  const list = filter === 'batch' ? batchBooks : mutoon;

  if (!isMock) {
    const realError = batchQ.error ?? mutoonQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void mutoonQ.refetch()} />;
    }
    if (batchQ.isLoading || mutoonQ.isLoading) {
      return <QuerySkeleton text="Loading your Mutoon progression…" />;
    }
    return (
      <RealMutoonList
        batchCode={batchQ.data?.code ?? ''}
        current={mutoonQ.data?.current ?? null}
        completed={mutoonQ.data?.completed ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Classical Texts · {activeStudentBatch.code}</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Mutoon &amp; Study Texts
          </h1>
          <p className="text-sm text-[#525D56]">
            Inspect your cohort’s active and completed Mutoon alongside the broader Sabeelun Najaah
            curriculum sequence.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          <button
            type="button"
            onClick={() => setFilter('batch')}
            className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
              filter === 'batch'
                ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                : 'text-[#525D56] hover:text-[#202923]'
            }`}
          >
            My Batch ({batchBooks.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
              filter === 'all'
                ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                : 'text-[#525D56] hover:text-[#202923]'
            }`}
          >
            Full Program ({mutoon.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {list.map((book) => {
          const isCurrent = activeStudentBatch.currentMutoonId === book.id;
          const isCompleted = activeStudentBatch.completedMutoonIds.includes(book.id);

          return (
            <Card key={book.id}>
              <CardHeader
                title={book.title}
                subtitle={`${book.discipline} · ${book.level} · ${book.totalSections} sections`}
                action={
                  <span className="text-xs font-medium text-[#173D35] inline-flex items-center gap-1.5">
                    {isCompleted && (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1E6B4B]" aria-hidden="true" />
                        <span className="text-[#1E6B4B]">Completed</span>
                      </>
                    )}
                    {isCurrent && <span>Current Cohort Text</span>}
                    {!isCompleted && !isCurrent && (
                      <span className="text-[#737B75]">Program Catalog</span>
                    )}
                  </span>
                }
              />

              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs text-[#737B75]">Author: {book.author}</p>
                  <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35]">
                    {book.arabicTitle}
                  </p>
                </div>

                <p className="text-sm text-[#525D56] leading-relaxed">{book.summary}</p>

                <ArabicTextBlock
                  text={book.sampleArabicExcerpt}
                  sourceLabel={book.arabicAuthor}
                  size="sm"
                />

                {(isCurrent || isCompleted) && (
                  <div className="pt-1 flex justify-end">
                    <Link
                      href="/student/materials"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Lessons &amp; Audio</span>
                    </Link>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
