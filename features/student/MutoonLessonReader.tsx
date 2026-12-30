'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  FileText,
  Headphones,
  Image as ImageIcon,
  StickyNote,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { LessonMaterial } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { WeeklyPortionPackCard } from '@/components/shared/WeeklyPortionPackCard';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentCourses } from '@/hooks/student/useStudentCourses';
import { useStudentLessons } from '@/hooks/student/useStudentLessons';
import { useStudentWeeklyPortions } from '@/hooks/student/useStudentWeeklyPortions';
import { packMediaUrls, materialPublicUrl } from '@/lib/material-urls';
import type { ApiLessonMaterialRow, ApiWeeklyPortionRow } from '@/types/api';
import type { WeeklyPortionPack } from '@/types/domain';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

/** Map a real API row to the domain shape, resolving storage keys to public URLs. */
function toPortionPackView(row: ApiWeeklyPortionRow): WeeklyPortionPack {
  const media = packMediaUrls(row);
  return {
    id: row.id,
    batchId: row.batchId,
    courseId: row.courseId,
    mutoonId: row.mutoonId,
    weekNumber: row.weekNumber,
    title: row.title,
    portionLabel: row.portionLabel,
    publishedAt: row.publishedAt,
    teacherName: row.teacherName,
    arabicTextSlide: row.arabicTextSlide || row.portionLabel,
    englishBookHeading: row.englishBookHeading ?? undefined,
    audioTitle: row.audioTitle,
    audioUrl: media.audioUrl,
    audioDurationSeconds: row.audioDurationSeconds,
    explanationAudioTitle: row.explanationAudioTitle ?? undefined,
    explanationAudioUrl: media.explanationAudioUrl,
    explanationAudioDurationSeconds: row.explanationAudioDurationSeconds ?? undefined,
    explanationNotes: row.explanationNotes,
    photoUrl: media.photoUrl,
    bookPageReference: media.pdfUrl ?? row.bookPageReference ?? undefined,
  };
}

function RealMutoonLessonReader() {
  const batchQ = useStudentBatch();
  const portionsQ = useStudentWeeklyPortions();
  const coursesQ = useStudentCourses();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [materialTab, setMaterialTab] = useState<'weekly_packs' | 'lessons'>('weekly_packs');
  const [arabicScale, setArabicScale] = useState<'sm' | 'md' | 'lg'>('lg');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [previewMaterial, setPreviewMaterial] = useState<ApiLessonMaterialRow | null>(null);

  const courses = coursesQ.data ?? [];
  const effectiveCourseId = selectedCourseId ?? courses[0]?.id ?? null;
  const lessonsQ = useStudentLessons(effectiveCourseId);
  const batchCode = batchQ.data?.code ?? '';
  const portions = portionsQ.data ?? [];
  const lessons = lessonsQ.data ?? [];

  const activeLesson =
    lessons.find((l) => l.id === selectedLessonId) ?? lessons[0];

  const error = batchQ.error ?? portionsQ.error ?? coursesQ.error ?? lessonsQ.error;
  if (error) {
    return <QueryError error={error} onRetry={() => void portionsQ.refetch()} />;
  }
  if (batchQ.isLoading || portionsQ.isLoading || coursesQ.isLoading) {
    return <QuerySkeleton text="Loading your lesson materials…" />;
  }

  if (lessons.length === 0 && portions.length === 0) {
    return (
      <EmptyState
        title="No lesson materials published yet"
        description="Weekly portion packs and Arabic Mutoon resources for your batch will appear here once pushed by your teacher."
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Mutoon &amp; Lesson Reader · {batchCode}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Learning Materials &amp; Arabic Texts
          </h1>
          <p className="text-sm text-[#525D56]">
            Access each week&apos;s teacher-pushed portion photo, recitation audio, and explanation
            (Sharh), plus the full course lesson reader.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            <button
              type="button"
              onClick={() => setMaterialTab('weekly_packs')}
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                materialTab === 'weekly_packs'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Weekly Portions ({portions.length})
            </button>
            <button
              type="button"
              onClick={() => setMaterialTab('lessons')}
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                materialTab === 'lessons'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Lesson Library
            </button>
          </div>

          {materialTab === 'lessons' && courses.length > 0 && (
            <>
              <select
                value={effectiveCourseId ?? ''}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setSelectedLessonId('');
                }}
                aria-label="Filter by course"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
                {(
                  [
                    { id: 'sm', label: 'A-' },
                    { id: 'md', label: 'A' },
                    { id: 'lg', label: 'A+' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setArabicScale(s.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                      arabicScale === s.id
                        ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                        : 'text-[#525D56] hover:text-[#202923]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      {materialTab === 'weekly_packs' ? (
        portions.length === 0 ? (
          <EmptyState
            title="No weekly portion packs pushed for your batch yet"
            description="When your teacher pushes this week's new portion photo, audio, and explanation, it will appear right here."
          />
        ) : (
          <div className="space-y-5">
            {portions.map((pack) => (
              <WeeklyPortionPackCard
                key={pack.id}
                pack={toPortionPackView(pack)}
                batchCode={batchCode}
                studentCtaHref="/student/new-memorization"
                storageAudioPlaceholders
              />
            ))}
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 border-r-0 lg:border-r border-[#E7E9E3] pr-0 lg:pr-4 space-y-2">
              <p className="px-2 py-1 text-xs font-medium text-[#737B75]">
                Lessons ({lessons.length})
              </p>
              <div className="space-y-1.5">
                {lessonsQ.isLoading && (
                  <p className="px-2 text-xs text-[#737B75]">Loading lessons…</p>
                )}
                {lessons.map((lesson) => {
                  const selected = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setSelectedLessonId(lesson.id)}
                      className={`w-full text-left rounded-lg p-3 border transition-colors cursor-pointer space-y-1 ${
                        selected
                          ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                          : 'bg-[#FAF8F2] text-[#202923] border-[#E7E9E3] hover:bg-[#EFECE0]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={selected ? 'text-[#E7E9E3]' : 'text-[#737B75]'}>
                          Lesson {lesson.orderIndex}
                        </span>
                        <Circle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selected ? 'text-[#E7E9E3]/60' : 'text-[#737B75]/50'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-sm font-medium leading-snug">{lesson.title}</p>
                      <p
                        dir="rtl"
                        lang="ar"
                        className={`font-arabic text-sm truncate ${
                          selected ? 'text-[#F7F5ED]' : 'text-[#173D35]'
                        }`}
                      >
                        {lesson.arabicTitle}
                      </p>
                    </button>
                  );
                })}
                {!lessonsQ.isLoading && lessons.length === 0 && (
                  <p className="px-2 text-xs text-[#737B75]">
                    No lessons published for this course yet.
                  </p>
                )}
              </div>
            </div>

            {activeLesson && (
              <div className="lg:col-span-8 space-y-5">
                <Card>
                  <CardHeader
                    title={`Lesson ${activeLesson.orderIndex}: ${activeLesson.title}`}
                    subtitle={`Assigned Portion: ${activeLesson.assignedPortion}`}
                    action={
                      <Link
                        href="/student/new-memorization"
                        className="text-xs font-medium text-[#173D35] hover:underline"
                      >
                        Submit Memorization Audio
                      </Link>
                    }
                  />

                  <div className="mt-4 pb-4 border-b border-[#E7E9E3] flex flex-wrap items-center justify-between gap-2">
                    <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#173D35]">
                      {activeLesson.arabicTitle}
                    </p>
                  </div>

                  <div className="mt-5 space-y-5">
                    {activeLesson.materials.map((mat) => {
                      if (mat.type === 'arabic_text' && mat.arabicContent) {
                        return (
                          <ArabicTextBlock
                            key={mat.id}
                            title={mat.title}
                            text={mat.arabicContent}
                            size={arabicScale}
                          />
                        );
                      }

                      if (mat.type === 'metn_audio' || mat.type === 'shaykh_audio') {
                        return (
                          <div key={mat.id} className="space-y-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                              <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {mat.type === 'metn_audio'
                                  ? 'Matn Recited Audio (For Memorization & Harakaat)'
                                  : 'Shaykh’s Explanation Audio (Sharh)'}
                              </span>
                            </div>
                            <AudioPlayer
                              title={mat.title}
                              subtitle={mat.description ?? undefined}
                              durationSeconds={mat.durationSeconds ?? 120}
                              srcUrl={materialPublicUrl(mat.storageKey)}
                            />
                          </div>
                        );
                      }

                      if (mat.type === 'resource_note') {
                        return (
                          <div
                            key={mat.id}
                            className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-1.5"
                          >
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                              <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{mat.title}</span>
                            </div>
                            <p className="text-sm text-[#525D56] leading-relaxed">
                              {mat.description}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={mat.id}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {mat.type === 'book_photo' ? (
                              <ImageIcon className="w-4 h-4 text-[#173D35] mt-0.5 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-[#173D35] mt-0.5 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#202923]">{mat.title}</p>
                              <p className="text-xs text-[#737B75] mt-0.5">
                                {mat.description ?? mat.fileSizeLabel ?? 'Reference material'} ·{' '}
                                {mat.pageReference ?? 'Study sheet'}
                              </p>
                            </div>
                          </div>
                          {materialPublicUrl(mat.storageKey) ? (
                            <a
                              href={materialPublicUrl(mat.storageKey)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#F7F5ED] shrink-0"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Open {mat.type === 'book_photo' ? 'Photo' : 'PDF'}</span>
                            </a>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPreviewMaterial(mat)}
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Inspect {mat.type === 'book_photo' ? 'Photo' : 'PDF'}</span>
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            )}
          </div>

          <Modal
            open={Boolean(previewMaterial)}
            onClose={() => setPreviewMaterial(null)}
            title={previewMaterial?.title ?? 'Material Preview'}
            description={
              previewMaterial?.pageReference
                ? `${previewMaterial.pageReference} · ${previewMaterial.fileSizeLabel ?? 'Annotated plate'}`
                : undefined
            }
            footer={
              <Button variant="primary" size="sm" onClick={() => setPreviewMaterial(null)}>
                Close Preview
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
                <p className="text-xs text-[#737B75]">
                  Archived resource attached to this lesson. Streaming playback is provided once
                  your teacher publishes the storage upload.
                </p>
                <p className="text-xs text-[#525D56] leading-relaxed">
                  {previewMaterial?.description ??
                    'Verified vocalized reference sheet matching the printed Mutoon booklet used in Sabeelun Najaah.'}
                </p>
              </div>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}

export function MutoonLessonReader() {
  const {
    activeStudentBatch,
    courses,
    lessons,
    mutoon,
    weeklyPortions,
    completedLessonIds,
    toggleLessonCompleted,
  } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const portionsQ = useStudentWeeklyPortions({ enabled: !isMock });
  const coursesQ = useStudentCourses({ enabled: !isMock });

  const [materialTab, setMaterialTab] = useState<'weekly_packs' | 'lessons'>('weekly_packs');

  const batchPortionPacks = useMemo(
    () => workspaceService.getBatchWeeklyPortions(weeklyPortions, activeStudentBatch.id),
    [weeklyPortions, activeStudentBatch.id]
  );

  const studentCourses = useMemo(
    () => workspaceService.getStudentCourses(courses, activeStudentBatch.id),
    [courses, activeStudentBatch.id]
  );

  const batchLessons = useMemo(() => {
    const courseIds = studentCourses.map((c) => c.id);
    return lessons
      .filter((l) => courseIds.includes(l.courseId))
      .sort((a, b) => a.order - b.order);
  }, [lessons, studentCourses]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    batchLessons[0]?.id ?? ''
  );
  const [arabicScale, setArabicScale] = useState<'sm' | 'md' | 'lg'>('lg');
  const [previewMaterial, setPreviewMaterial] = useState<LessonMaterial | null>(null);

  const visibleLessons = useMemo(() => {
    if (selectedCourseId === 'all') return batchLessons;
    return batchLessons.filter((l) => l.courseId === selectedCourseId);
  }, [batchLessons, selectedCourseId]);

  const activeLesson =
    visibleLessons.find((l) => l.id === selectedLessonId) ?? visibleLessons[0];

  if (!isMock) {
    const realError = batchQ.error ?? portionsQ.error ?? coursesQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void portionsQ.refetch()} />;
    }
    if (batchQ.isLoading || portionsQ.isLoading || coursesQ.isLoading) {
      return <QuerySkeleton text="Loading your lesson materials…" />;
    }
    return <RealMutoonLessonReader />;
  }

  if (batchLessons.length === 0 && batchPortionPacks.length === 0) {
    return (
      <EmptyState
        title="No lesson materials published yet"
        description={`Weekly portion packs and Arabic Mutoon resources for ${activeStudentBatch.name} will appear here once pushed by your teacher.`}
      />
    );
  }

  const activeMatn = mutoon.find((m) => m.id === activeLesson?.mutoonId);
  const isStudied = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Mutoon &amp; Lesson Reader · {activeStudentBatch.code}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Learning Materials &amp; Arabic Texts
          </h1>
          <p className="text-sm text-[#525D56]">
            Access each week&apos;s teacher-pushed portion photo, recitation audio, and explanation
            (Sharh), plus the full course lesson reader.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            <button
              type="button"
              onClick={() => setMaterialTab('weekly_packs')}
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                materialTab === 'weekly_packs'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Weekly Portions ({batchPortionPacks.length})
            </button>
            <button
              type="button"
              onClick={() => setMaterialTab('lessons')}
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                materialTab === 'lessons'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Lesson Library ({batchLessons.length})
            </button>
          </div>

          {materialTab === 'lessons' && (
            <>
              <select
                value={selectedCourseId}
                onChange={(e) => {
                  const nextCourse = e.target.value;
                  setSelectedCourseId(nextCourse);
                  const first =
                    nextCourse === 'all'
                      ? batchLessons[0]
                      : batchLessons.find((l) => l.courseId === nextCourse);
                  if (first) setSelectedLessonId(first.id);
                }}
                aria-label="Filter by course"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
              >
                <option value="all">All Batch Courses</option>
                {studentCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
                {(
                  [
                    { id: 'sm', label: 'A-' },
                    { id: 'md', label: 'A' },
                    { id: 'lg', label: 'A+' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setArabicScale(s.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                      arabicScale === s.id
                        ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                        : 'text-[#525D56] hover:text-[#202923]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      {materialTab === 'weekly_packs' ? (
        batchPortionPacks.length === 0 ? (
          <EmptyState
            title="No weekly portion packs pushed for your batch yet"
            description="When your teacher pushes this week's new portion photo, audio, and explanation, it will appear right here."
          />
        ) : (
          <div className="space-y-5">
            {batchPortionPacks.map((pack) => {
              const matn = mutoon.find((m) => m.id === pack.mutoonId);
              return (
                <WeeklyPortionPackCard
                  key={pack.id}
                  pack={pack}
                  batchCode={activeStudentBatch.code}
                  matn={matn}
                  studentCtaHref="/student/new-memorization"
                />
              );
            })}
          </div>
        )
      ) : (
        <>
          {/* Two-Column Reader Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lesson Selector List */}
        <div className="lg:col-span-4 border-r-0 lg:border-r border-[#E7E9E3] pr-0 lg:pr-4 space-y-2">
          <p className="px-2 py-1 text-xs font-medium text-[#737B75]">
            Lessons ({visibleLessons.length})
          </p>
          <div className="space-y-1.5">
            {visibleLessons.map((lesson) => {
              const selected = activeLesson?.id === lesson.id;
              const studied = completedLessonIds.includes(lesson.id);
              const lessonMatn = mutoon.find((m) => m.id === lesson.mutoonId);

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full text-left rounded-lg p-3 border transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                      : 'bg-[#FAF8F2] text-[#202923] border-[#E7E9E3] hover:bg-[#EFECE0]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={selected ? 'text-[#E7E9E3]' : 'text-[#737B75]'}>
                      Lesson {lesson.order} · {lessonMatn?.title}
                    </span>
                    {studied ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#C6A66B]' : 'text-[#1E6B4B]'
                        }`}
                        aria-label="Lesson studied"
                      />
                    ) : (
                      <Circle
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#E7E9E3]/60' : 'text-[#737B75]/50'
                        }`}
                        aria-label="Lesson pending"
                      />
                    )}
                  </div>
                  <p className="text-sm font-medium leading-snug">{lesson.title}</p>
                  <p
                    dir="rtl"
                    lang="ar"
                    className={`font-arabic text-sm truncate ${
                      selected ? 'text-[#F7F5ED]' : 'text-[#173D35]'
                    }`}
                  >
                    {lesson.arabicTitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Lesson Content */}
        {activeLesson && (
          <div className="lg:col-span-8 space-y-5">
            <Card>
              <CardHeader
                title={`Lesson ${activeLesson.order}: ${activeLesson.title}`}
                subtitle={`${activeMatn?.title ?? ''} · Assigned Portion: ${activeLesson.assignedPortion}`}
                action={
                  <Button
                    variant={isStudied ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => toggleLessonCompleted(activeLesson.id)}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isStudied ? 'Studied' : 'Mark as Studied'}</span>
                  </Button>
                }
              />

              <div className="mt-4 pb-4 border-b border-[#E7E9E3] flex flex-wrap items-center justify-between gap-2">
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-xl text-[#173D35]"
                >
                  {activeLesson.arabicTitle}
                </p>
                <Link
                  href="/student/new-memorization"
                  className="text-xs font-medium text-[#173D35] hover:underline"
                >
                  Submit Memorization Audio
                </Link>
              </div>

              <div className="mt-5 space-y-5">
                {activeLesson.materials.map((mat) => {
                  if (mat.type === 'arabic_text' && mat.arabicContent) {
                    return (
                      <ArabicTextBlock
                        key={mat.id}
                        title={mat.title}
                        sourceLabel={activeMatn?.arabicAuthor}
                        text={mat.arabicContent}
                        size={arabicScale}
                      />
                    );
                  }

                  if (mat.type === 'metn_audio') {
                    return (
                      <div key={mat.id} className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                          <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Matn Recited Audio (For Memorization &amp; Harakaat)</span>
                        </div>
                        <AudioPlayer
                          title={mat.title}
                          subtitle={mat.description}
                          durationSeconds={mat.durationSeconds ?? 120}
                        />
                      </div>
                    );
                  }

                  if (mat.type === 'shaykh_audio') {
                    return (
                      <div key={mat.id} className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#202923]">
                          <Headphones className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                          <span>Shaykh’s Explanation Audio (Sharh)</span>
                        </div>
                        <AudioPlayer
                          title={mat.title}
                          subtitle={mat.description}
                          durationSeconds={mat.durationSeconds ?? 600}
                        />
                      </div>
                    );
                  }

                  if (mat.type === 'resource_note') {
                    return (
                      <div
                        key={mat.id}
                        className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                          <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{mat.title}</span>
                        </div>
                        <p className="text-sm text-[#525D56] leading-relaxed">
                          {mat.description}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={mat.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {mat.type === 'book_photo' ? (
                          <ImageIcon className="w-4 h-4 text-[#173D35] mt-0.5 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-[#173D35] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202923]">{mat.title}</p>
                          <p className="text-xs text-[#737B75] mt-0.5">
                            {mat.description ?? mat.fileSizeLabel ?? 'Reference material'} ·{' '}
                            {mat.pageReference ?? 'Study sheet'}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewMaterial(mat)}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Inspect {mat.type === 'book_photo' ? 'Photo' : 'PDF'}</span>
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* PDF / Book Photograph Preview Modal */}
      <Modal
        open={Boolean(previewMaterial)}
        onClose={() => setPreviewMaterial(null)}
        title={previewMaterial?.title ?? 'Material Preview'}
        description={
          previewMaterial?.pageReference
            ? `${previewMaterial.pageReference} · ${previewMaterial.fileSizeLabel ?? 'Annotated plate'}`
            : undefined
        }
        footer={
          <Button variant="primary" size="sm" onClick={() => setPreviewMaterial(null)}>
            Close Preview
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
            <p className="text-xs text-[#737B75]">
              Preview Sheet (Simulated Document Viewer for {activeMatn?.title})
            </p>
            {activeMatn && (
              <ArabicTextBlock
                title={activeMatn.arabicTitle}
                text={activeMatn.sampleArabicExcerpt}
                size="md"
              />
            )}
            <p className="text-xs text-[#525D56] leading-relaxed">
              {previewMaterial?.description ??
                'Verified vocalized reference sheet matching the printed Mutoon booklet used in Sabeelun Najaah.'}
            </p>
          </div>
        </div>
      </Modal>
        </>
      )}
    </div>
  );
}
