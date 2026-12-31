'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Plus, Send } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { ResultPublishStatus, WeeklyResultRecord } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherWeeklyResults } from '@/hooks/teacher/useTeacherWeeklyResults';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherStudents } from '@/hooks/teacher/useTeacherStudents';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { num, type ApiWeeklyResultRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode inner component ────────────────────────────────────────────────
function RealWeeklyResultsWorkspace({ scope }: { scope: 'teacher' | 'admin' }) {
  const queryClient = useQueryClient();
  const batchesQuery = useTeacherBatches();

  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<ApiWeeklyResultRow | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formStudentId, setFormStudentId] = useState('');
  const [formCourseId, setFormCourseId] = useState('');
  const [formMutoonTitle, setFormMutoonTitle] = useState('');
  const [formWeekNumber, setFormWeekNumber] = useState('1');
  const [formWeekLabel, setFormWeekLabel] = useState('Week 1');
  const [formDaily, setFormDaily] = useState('0');
  const [formDailyMax, setFormDailyMax] = useState('20');
  const [formNewMem, setFormNewMem] = useState('0');
  const [formNewMemMax, setFormNewMemMax] = useState('20');
  const [formWeekly, setFormWeekly] = useState('');
  const [formWeeklyMax, setFormWeeklyMax] = useState('10');
  const [formRecital, setFormRecital] = useState('0');
  const [formRecitalMax, setFormRecitalMax] = useState('2.5');
  const [formAttended, setFormAttended] = useState(true);
  const [formFeedback, setFormFeedback] = useState('');

  const apiBatches = batchesQuery.data ?? [];

  React.useEffect(() => {
    if (apiBatches.length > 0 && !selectedBatchId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedBatchId(apiBatches[0].id);
    }
  }, [apiBatches, selectedBatchId]);

  const weeklyResultsQuery = useTeacherWeeklyResults(
    selectedBatchId ? { batchId: selectedBatchId } : undefined
  );
  const studentsQuery = useTeacherStudents(selectedBatchId || undefined);

  const rows = weeklyResultsQuery.data ?? [];
  const apiStudents = studentsQuery.data ?? [];
  const draftCount = rows.filter((r) => r.status === 'draft').length;

  const selectedBatch = apiBatches.find((b) => b.id === selectedBatchId);
  const sc = selectedBatch?.scoringConfig;

  const openAddModal = () => {
    setEditingRow(undefined);
    setFormStudentId(apiStudents[0]?.id ?? '');
    setFormCourseId('');
    setFormMutoonTitle('');
    setFormWeekNumber('1');
    setFormWeekLabel('Week 1');
    setFormDaily('0');
    setFormDailyMax(String(num(sc?.maxThathbeet) || 20));
    setFormNewMem('0');
    setFormNewMemMax(String(num(sc?.maxNewMemorization) || 20));
    setFormWeekly(sc?.useWeeklyThathbeet ? '0' : '');
    setFormWeeklyMax(String(num(sc?.maxWeeklyThathbeet) || 10));
    setFormRecital('0');
    setFormRecitalMax('2.5');
    setFormAttended(true);
    setFormFeedback('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (row: ApiWeeklyResultRow) => {
    setEditingRow(row);
    setFormStudentId(row.studentId);
    setFormCourseId(row.courseId);
    setFormMutoonTitle(row.mutoonTitle);
    setFormWeekNumber(String(row.weekNumber));
    setFormWeekLabel(row.weekLabel);
    setFormDaily(String(num(row.dailyThathbeetScore)));
    setFormDailyMax(String(num(row.dailyThathbeetMax)));
    setFormNewMem(String(num(row.newMemorizationScore)));
    setFormNewMemMax(String(num(row.newMemorizationMax)));
    setFormWeekly(row.weeklyThathbeetScore !== null ? String(num(row.weeklyThathbeetScore)) : '');
    setFormWeeklyMax(String(num(row.weeklyThathbeetMax) || 10));
    setFormRecital(String(num(row.liveRecitalScore)));
    setFormRecitalMax(String(num(row.liveRecitalMax)));
    setFormAttended(row.recitalAttended);
    setFormFeedback(row.teacherFeedback);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (status: ResultPublishStatus) => {
    if (!selectedBatchId || !formStudentId || !formWeekLabel.trim()) {
      setFormError('Please select a student and provide a week label.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/teacher/weekly-results', {
        method: 'POST',
        body: {
          studentId: formStudentId,
          batchId: selectedBatchId,
          courseId: formCourseId || selectedBatchId,
          mutoonTitle: formMutoonTitle.trim() || 'Assigned Mutoon',
          weekNumber: Number(formWeekNumber) || 1,
          weekLabel: formWeekLabel.trim(),
          status,
          dailyThathbeetScore: Number(formDaily) || 0,
          dailyThathbeetMax: Number(formDailyMax) || 20,
          newMemorizationScore: Number(formNewMem) || 0,
          newMemorizationMax: Number(formNewMemMax) || 20,
          weeklyThathbeetScore: formWeekly !== '' ? Number(formWeekly) || 0 : null,
          weeklyThathbeetMax: formWeekly !== '' ? Number(formWeeklyMax) || 10 : null,
          liveRecitalScore: Number(formRecital) || 0,
          liveRecitalMax: Number(formRecitalMax) || 2.5,
          recitalAttended: formAttended,
          teacherFeedback: formFeedback.trim() || '',
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      const st = apiStudents.find((s) => s.id === formStudentId);
      setNotice(`${status === 'published' ? 'Published' : 'Saved draft'} weekly result for ${st?.fullName ?? 'student'} (${formWeekLabel.trim()}).`);
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save weekly result.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishDrafts = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/teacher/weekly-results/publish', {
        method: 'POST',
        body: { batchId: selectedBatchId },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setNotice(`Published draft weekly results for ${selectedBatch?.code ?? 'batch'}.`);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Failed to publish drafts.');
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQuery.isLoading) return <QuerySkeleton text="Loading weekly results…" />;
  if (batchesQuery.error) return <QueryError error={batchesQuery.error} onRetry={() => { void batchesQuery.refetch(); }} />;

  const columns: DataColumn<ApiWeeklyResultRow>[] = [
    {
      key: 'week',
      header: 'Week & Student',
      render: (row) => {
        const st = apiStudents.find((s) => s.id === row.studentId);
        return (
          <div>
            <p className="font-medium text-[#202923]">{st?.fullName ?? row.studentId}</p>
            <p className="text-xs text-[#737B75]">{row.weekLabel} · {row.mutoonTitle}</p>
          </div>
        );
      },
    },
    {
      key: 'scores',
      header: 'Category Breakdown',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>Daily: {num(row.dailyThathbeetScore)}/{num(row.dailyThathbeetMax)} · New: {num(row.newMemorizationScore)}/{num(row.newMemorizationMax)}</p>
          <p>Recital: {num(row.liveRecitalScore)}/{num(row.liveRecitalMax)}{row.weeklyThathbeetScore !== null ? ` · Weekly: ${num(row.weeklyThathbeetScore)}/${num(row.weeklyThathbeetMax)}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Weekly Total',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular font-semibold text-[#173D35]">
          {num(row.weeklyTotal)} / {num(row.weeklyMax)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openEditModal(row)}>
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Ongoing Study Tracking · Distinct from Final Examinations</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Results Management</h1>
          <p className="text-sm text-[#525D56]">Publish weekly scores for Daily Thathbeet, New Memorization, conditional Weekly Thathbeet, and Live Recital participation.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {draftCount > 0 && (
            <Button variant="secondary" size="sm" loading={submitting} disabled={submitting} onClick={() => { void handlePublishDrafts(); }}>
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publish Drafts ({draftCount})</span>
            </Button>
          )}
          <Button size="sm" onClick={openAddModal}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Weekly Result</span>
          </Button>
        </div>
      </header>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select value={selectedBatchId} onChange={(e) => setSelectedBatchId(e.target.value)} aria-label="Select batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]">
            {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.name}</option>))}
          </select>
          <p className="text-xs text-[#737B75]">Weekly Thathbeet: <strong className="text-[#202923]">{sc?.useWeeklyThathbeet ? 'Included' : 'Not active'}</strong></p>
        </div>
      </Card>

      {weeklyResultsQuery.isLoading ? (
        <QuerySkeleton text="Loading results…" />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search student or week..."
          searchableText={(row) => {
            const st = apiStudents.find((s) => s.id === row.studentId);
            return `${st?.fullName ?? ''} ${row.weekLabel} ${row.mutoonTitle}`;
          }}
          emptyTitle="No weekly results recorded for this batch"
          emptyDescription="Add a weekly performance record above to track Daily Thathbeet, New Memorization, and Live Recitals."
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingRow ? 'Edit Weekly Result' : 'Add Weekly Performance Result'} description={`${selectedBatch?.code ?? ''} · ${editingRow ? 'Update existing record' : 'New record'}`}>
        <div className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Student &amp; Week</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Student" htmlFor="rwres-student" required>
                <Select id="rwres-student" value={formStudentId} onChange={(e) => setFormStudentId(e.target.value)}>
                  {apiStudents.map((s) => (<option key={s.id} value={s.id}>{s.fullName}</option>))}
                </Select>
              </FieldWrapper>
              <FieldWrapper label="Mutoon Title" htmlFor="rwres-mutoon">
                <Input id="rwres-mutoon" value={formMutoonTitle} onChange={(e) => setFormMutoonTitle(e.target.value)} placeholder="e.g., Al-Arba'een An-Nawawiyyah" />
              </FieldWrapper>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldWrapper label="Week #" htmlFor="rwres-num" required>
                <Input id="rwres-num" type="number" min={1} value={formWeekNumber} onChange={(e) => setFormWeekNumber(e.target.value)} />
              </FieldWrapper>
              <div className="sm:col-span-2">
                <FieldWrapper label="Week Label" htmlFor="rwres-label" required>
                  <Input id="rwres-label" value={formWeekLabel} onChange={(e) => setFormWeekLabel(e.target.value)} />
                </FieldWrapper>
              </div>
            </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Weekly Scores</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <FieldWrapper label={`Daily / ${formDailyMax}`} htmlFor="rwres-daily">
                <Input id="rwres-daily" type="number" step="0.5" value={formDaily} onChange={(e) => setFormDaily(e.target.value)} />
              </FieldWrapper>
              <FieldWrapper label={`New Mem / ${formNewMemMax}`} htmlFor="rwres-new">
                <Input id="rwres-new" type="number" step="0.5" value={formNewMem} onChange={(e) => setFormNewMem(e.target.value)} />
              </FieldWrapper>
              {(sc?.useWeeklyThathbeet || formWeekly !== '') && (
                <FieldWrapper label={`Weekly / ${formWeeklyMax}`} htmlFor="rwres-weekly">
                  <Input id="rwres-weekly" type="number" step="0.5" value={formWeekly} onChange={(e) => setFormWeekly(e.target.value)} />
                </FieldWrapper>
              )}
              <FieldWrapper label={`Recital / ${formRecitalMax}`} htmlFor="rwres-rec">
                <Input id="rwres-rec" type="number" step="0.5" value={formRecital} onChange={(e) => setFormRecital(e.target.value)} />
              </FieldWrapper>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#202923] cursor-pointer">
              <input type="checkbox" checked={formAttended} onChange={(e) => setFormAttended(e.target.checked)} className="w-4 h-4 accent-[#173D35]" />
              <span>Attended Weekly Live Recital</span>
            </label>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Recital Record</h3>
            <FieldWrapper label="Recital Notes (Optional)" htmlFor="rwres-fb">
              <Textarea id="rwres-fb" rows={2} value={formFeedback} onChange={(e) => setFormFeedback(e.target.value)} placeholder="Optional notes from the weekly live recital session..." />
            </FieldWrapper>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="secondary" size="sm" loading={submitting} disabled={submitting} onClick={() => { void handleSave('draft'); }}>{submitting ? 'Saving…' : 'Save Draft'}</Button>
            <Button size="sm" loading={submitting} disabled={submitting} onClick={() => { void handleSave('published'); }}>{submitting ? 'Publishing…' : 'Publish Weekly Result'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Mock-mode workspace ───────────────────────────────────────────────────────
export function WeeklyResultsManagementWorkspace({
  scope,
}: {
  scope: 'teacher' | 'admin';
}) {
  /* eslint-disable react-hooks/rules-of-hooks */
  if (!isMock && scope === 'teacher') return <RealWeeklyResultsWorkspace scope={scope} />;

  const {
    activeTeacher,
    batches,
    courses,
    students,
    scoringConfigs,
    weeklyResults,
    upsertWeeklyResultMock,
    publishBatchWeeklyResultsMock,
  } = useSabeel();

  const visibleBatches = useMemo(() => {
    if (scope === 'admin') return batches;
    return batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id));
  }, [batches, scope, activeTeacher.assignedBatchIds]);

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    visibleBatches.find((b) => b.id === 'batch-03')?.id ?? visibleBatches[0]?.id ?? 'batch-03'
  );
  const [notice, setNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formStudentId, setFormStudentId] = useState('');
  const [formCourseId, setFormCourseId] = useState('');
  const [formWeekNumber, setFormWeekNumber] = useState('14');
  const [formWeekLabel, setFormWeekLabel] = useState('Week 14 · Nov 28 – Dec 4');
  const [formDaily, setFormDaily] = useState('18');
  const [formNewMem, setFormNewMem] = useState('18');
  const [formWeekly, setFormWeekly] = useState('9');
  const [formRecital, setFormRecital] = useState('2.5');
  const [formAttended, setFormAttended] = useState(true);
  const [formFeedback, setFormFeedback] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedBatch =
    visibleBatches.find((b) => b.id === selectedBatchId) ?? visibleBatches[0];
  const batchCourses = courses.filter((c) => c.batchId === selectedBatch?.id);
  const batchStudents = students.filter((s) => s.batchId === selectedBatch?.id);
  const activeConfig = scoringConfigs.find((c) => c.batchId === selectedBatch?.id);
  const weeklyEnabled = Boolean(
    selectedBatch?.weeklyThathbeetEnabled && activeConfig?.useWeeklyThathbeet !== false
  );

  const filteredWeekly = useMemo(
    () =>
      weeklyResults
        .filter((w) => w.batchId === selectedBatch?.id)
        .sort((a, b) => b.weekNumber - a.weekNumber),
    [weeklyResults, selectedBatch?.id]
  );

  const draftCount = filteredWeekly.filter((w) => w.status === 'draft').length;

  const openAddModal = () => {
    setEditingId(undefined);
    setFormStudentId(batchStudents[0]?.id ?? students[0]?.id ?? '');
    setFormCourseId(batchCourses[0]?.id ?? courses[0]?.id ?? '');
    setFormWeekNumber(selectedBatch?.id === 'batch-04' ? '4' : '15');
    setFormWeekLabel(
      selectedBatch?.id === 'batch-04'
        ? 'Week 4 · Dec 5 – Dec 11'
        : 'Week 15 · Dec 5 – Dec 11'
    );
    setFormDaily('18');
    setFormNewMem('18');
    setFormWeekly(weeklyEnabled ? '9' : '');
    setFormRecital('2.5');
    setFormAttended(true);
    setFormFeedback('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: WeeklyResultRecord) => {
    setEditingId(rec.id);
    setFormStudentId(rec.studentId);
    setFormCourseId(rec.courseId);
    setFormWeekNumber(String(rec.weekNumber));
    setFormWeekLabel(rec.weekLabel);
    setFormDaily(String(rec.dailyThathbeetScore));
    setFormNewMem(String(rec.newMemorizationScore));
    setFormWeekly(rec.weeklyThathbeetScore !== null ? String(rec.weeklyThathbeetScore) : '');
    setFormRecital(String(rec.liveRecitalScore));
    setFormAttended(rec.recitalAttended);
    setFormFeedback(rec.teacherFeedback);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (status: ResultPublishStatus) => {
    if (!selectedBatch || !formStudentId || !formCourseId || !formWeekLabel.trim()) {
      setFormError('Please select a student, course, and week label.');
      return;
    }

    const course = courses.find((c) => c.id === formCourseId);
    upsertWeeklyResultMock({
      id: editingId,
      studentId: formStudentId,
      batchId: selectedBatch.id,
      courseId: formCourseId,
      mutoonTitle: course?.title ?? 'Assigned Mutoon',
      weekNumber: Number(formWeekNumber) || 1,
      weekLabel: formWeekLabel.trim(),
      status,
      dailyThathbeetScore: Number(formDaily) || 0,
      dailyThathbeetMax: activeConfig?.maxThathbeet ?? 20,
      newMemorizationScore: Number(formNewMem) || 0,
      newMemorizationMax: activeConfig?.maxNewMemorization ?? 20,
      weeklyThathbeetScore: weeklyEnabled ? Number(formWeekly) || 0 : null,
      weeklyThathbeetMax: weeklyEnabled ? activeConfig?.maxWeeklyThathbeet ?? 10 : null,
      liveRecitalScore: Number(formRecital) || 0,
      liveRecitalMax: 2.5,
      recitalAttended: formAttended,
      teacherFeedback: formFeedback.trim() || 'Steady progress maintained this week.',
    });

    const st = students.find((s) => s.id === formStudentId);
    setNotice(
      `${status === 'published' ? 'Published' : 'Saved draft'} weekly result for ${st?.fullName ?? 'student'} (${formWeekLabel.trim()}).`
    );
    setModalOpen(false);
  };

  const handlePublishDrafts = () => {
    if (!selectedBatch) return;
    const count = publishBatchWeeklyResultsMock(selectedBatch.id);
    setNotice(
      count > 0
        ? `Published ${count} weekly result(s) for ${selectedBatch.code}.`
        : 'No draft weekly results pending publication.'
    );
  };

  const columns: DataColumn<WeeklyResultRecord>[] = [
    {
      key: 'week',
      header: 'Week & Student',
      render: (row) => {
        const st = students.find((s) => s.id === row.studentId);
        return (
          <div>
            <p className="font-medium text-[#202923]">{st?.fullName ?? 'Student'}</p>
            <p className="text-xs text-[#737B75]">
              {row.weekLabel} · {row.mutoonTitle}
            </p>
          </div>
        );
      },
    },
    {
      key: 'scores',
      header: 'Category Breakdown',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>
            Daily: {row.dailyThathbeetScore}/{row.dailyThathbeetMax} · New:{' '}
            {row.newMemorizationScore}/{row.newMemorizationMax}
          </p>
          <p>
            Recital: {row.liveRecitalScore}/{row.liveRecitalMax}
            {row.weeklyThathbeetScore !== null
              ? ` · Weekly: ${row.weeklyThathbeetScore}/${row.weeklyThathbeetMax}`
              : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Weekly Total',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular font-semibold text-[#173D35]">
          {row.weeklyTotal} / {row.weeklyMax}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openEditModal(row)}>
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Ongoing Study Tracking · Distinct from Final Examinations
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Results Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Publish weekly scores for Daily Thathbeet, New Memorization, conditional Weekly
            Thathbeet, and Live Recital participation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {draftCount > 0 && (
            <Button variant="secondary" size="sm" onClick={handlePublishDrafts}>
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publish Drafts ({draftCount})</span>
            </Button>
          )}
          <Button size="sm" onClick={openAddModal}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Weekly Result</span>
          </Button>
        </div>
      </header>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={selectedBatch?.id ?? ''}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            aria-label="Select batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            {visibleBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>

          <p className="text-xs text-[#737B75]">
            Weekly Thathbeet:{' '}
            <strong className="text-[#202923]">
              {weeklyEnabled ? 'Included for this cohort' : 'Not active for this cohort'}
            </strong>
          </p>
        </div>
      </Card>

      <DataTable
        data={filteredWeekly}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search student or week..."
        searchableText={(row) => {
          const st = students.find((s) => s.id === row.studentId);
          return `${st?.fullName ?? ''} ${row.weekLabel} ${row.mutoonTitle}`;
        }}
        emptyTitle="No weekly results recorded for this batch"
        emptyDescription="Add a weekly performance record above to track Daily Thathbeet, New Memorization, and Live Recitals."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Weekly Result' : 'Add Weekly Performance Result'}
        description={`${selectedBatch?.code ?? ''} · Linked to batch, student, week, and Mutoon`}
      >
        <div className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Student &amp; Week</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Student" htmlFor="wres-student" required>
              <Select
                id="wres-student"
                value={formStudentId}
                onChange={(e) => setFormStudentId(e.target.value)}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Course / Mutoon" htmlFor="wres-course" required>
              <Select
                id="wres-course"
                value={formCourseId}
                onChange={(e) => setFormCourseId(e.target.value)}
              >
                {(batchCourses.length > 0 ? batchCourses : courses).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Week #" htmlFor="wres-num" required>
              <Input
                id="wres-num"
                type="number"
                min={1}
                value={formWeekNumber}
                onChange={(e) => setFormWeekNumber(e.target.value)}
              />
            </FieldWrapper>

            <div className="sm:col-span-2">
              <FieldWrapper label="Week Label" htmlFor="wres-label" required>
                <Input
                  id="wres-label"
                  value={formWeekLabel}
                  onChange={(e) => setFormWeekLabel(e.target.value)}
                />
              </FieldWrapper>
            </div>
          </div>

          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Weekly Scores</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FieldWrapper
              label={`Daily / ${activeConfig?.maxThathbeet ?? 20}`}
              htmlFor="wres-daily"
            >
              <Input
                id="wres-daily"
                type="number"
                step="0.5"
                value={formDaily}
                onChange={(e) => setFormDaily(e.target.value)}
              />
            </FieldWrapper>

            <FieldWrapper
              label={`New Mem / ${activeConfig?.maxNewMemorization ?? 20}`}
              htmlFor="wres-new"
            >
              <Input
                id="wres-new"
                type="number"
                step="0.5"
                value={formNewMem}
                onChange={(e) => setFormNewMem(e.target.value)}
              />
            </FieldWrapper>

            {weeklyEnabled && (
              <FieldWrapper
                label={`Weekly / ${activeConfig?.maxWeeklyThathbeet ?? 10}`}
                htmlFor="wres-weekly"
              >
                <Input
                  id="wres-weekly"
                  type="number"
                  step="0.5"
                  value={formWeekly}
                  onChange={(e) => setFormWeekly(e.target.value)}
                />
              </FieldWrapper>
            )}

            <FieldWrapper label="Recital / 2.5" htmlFor="wres-rec">
              <Input
                id="wres-rec"
                type="number"
                step="0.5"
                value={formRecital}
                onChange={(e) => setFormRecital(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#202923] cursor-pointer">
            <input
              type="checkbox"
              checked={formAttended}
              onChange={(e) => setFormAttended(e.target.checked)}
              className="w-4 h-4 accent-[#173D35]"
            />
            <span>Attended Weekly Live Recital</span>
          </label>

          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Recital Record</h3>
          <FieldWrapper label="Recital Notes (Optional)" htmlFor="wres-fb">
            <Textarea
              id="wres-fb"
              rows={2}
              value={formFeedback}
              onChange={(e) => setFormFeedback(e.target.value)}
              placeholder="Optional notes from the weekly live recital session..."
            />
          </FieldWrapper>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleSave('draft')}>
              Save Draft
            </Button>
            <Button size="sm" onClick={() => handleSave('published')}>
              Publish Weekly Result
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
  /* eslint-enable react-hooks/rules-of-hooks */
}
