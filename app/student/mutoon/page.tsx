'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';

export default function StudentMutoonPage() {
  const { activeStudentBatch, mutoon } = useSabeel();
  const [filter, setFilter] = useState<'batch' | 'all'>('batch');

  const batchBooks = useMemo(() => {
    const ids = new Set([
      activeStudentBatch.currentMutoonId,
      ...activeStudentBatch.completedMutoonIds,
    ]);
    return mutoon.filter((m) => ids.has(m.id));
  }, [activeStudentBatch, mutoon]);

  const list = filter === 'batch' ? batchBooks : mutoon;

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
