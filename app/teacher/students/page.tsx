'use client';

import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StudentProfile } from '@/types/domain';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export default function TeacherStudentsPage() {
  const { activeTeacher, batches, students, submissions, recitalGroups } = useSabeel();
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);

  const assignedStudents = students.filter((s) =>
    activeTeacher.assignedBatchIds.includes(s.batchId)
  );
  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );

  const selectedSubs = selectedStudent
    ? submissions.filter((sub) => sub.studentId === selectedStudent.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Roster · {activeTeacher.fullName}</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Assigned Students
        </h1>
        <p className="text-sm text-[#525D56]">
          Students enrolled in batches assigned to you, including time zones, recital circles, and
          submission counts.
        </p>
      </div>

      <DataTable
        data={assignedStudents}
        rowKey={(r) => r.id}
        searchPlaceholder="Search student by name or email..."
        searchableText={(r) => `${r.fullName} ${r.email} ${r.timeZone}`}
        filterOptions={assignedBatches.map((b) => ({ label: b.code, value: b.id }))}
        filterValue={(r) => r.batchId}
        columns={[
          {
            key: 'student',
            header: 'Student',
            render: (r) => (
              <div>
                <p className="font-medium text-[#202923]">{r.fullName}</p>
                <p className="text-xs text-[#737B75]">{r.email}</p>
              </div>
            ),
          },
          {
            key: 'batch',
            header: 'Batch',
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#173D35]">
                {batches.find((b) => b.id === r.batchId)?.code}
              </span>
            ),
          },
          {
            key: 'tz',
            header: 'Local Time Zone',
            render: (r) => <span className="text-xs text-[#525D56]">{r.timeZone}</span>,
          },
          {
            key: 'streak',
            header: 'Daily Streak',
            align: 'right',
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#202923]">
                {r.dailyThathbeetStreak}d
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: () => <StatusBadge status="active" />,
          },
          {
            key: 'inspect',
            header: 'Profile',
            align: 'right',
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelectedStudent(r)}>
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName ?? 'Student Details'}
        description={
          selectedStudent
            ? `${batches.find((b) => b.id === selectedStudent.batchId)?.name ?? ''} · ${
                selectedStudent.timeZone
              }`
            : undefined
        }
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedStudent(null)}>
            Close
          </Button>
        }
      >
        {selectedStudent && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 text-xs">
              <div>
                <p className="text-[#737B75]">Recital Group</p>
                <p className="font-medium text-[#202923] mt-0.5">
                  {recitalGroups.find((g) => g.id === selectedStudent.recitalGroupId)?.name ??
                    'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-[#737B75]">Assignments Completed</p>
                <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                  {selectedStudent.completedAssignments} / {selectedStudent.totalAssigned}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#173D35]">
                Recent Audio Submissions ({selectedSubs.length})
              </p>
              {selectedSubs.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#202923]">{s.portionLabel}</p>
                    <p className="text-[#737B75]">{s.mutoonTitle}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
