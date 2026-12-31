'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { InlineLoading } from '@/components/ui/LoadingStates';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { apiFetch } from '@/lib/api-client';

interface EligibilityRow {
  studentId: string;
  studentName: string;
  eligibilitySource: string;
  exceptionReason: string | null;
}

interface Props {
  paperId: string;
  onClose(): void;
}

export function EligibilityPanel({ paperId, onClose }: Props) {
  const [rows, setRows] = useState<EligibilityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exceptionStudentId, setExceptionStudentId] = useState('');
  const [exceptionReason, setExceptionReason] = useState('');
  const [grantingException, setGrantingException] = useState(false);
  const [grantError, setGrantError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    apiFetch<EligibilityRow[]>(`/api/admin/exam-papers/${paperId}/eligibility`)
      .then((data) => { setRows(Array.isArray(data) ? data : []); setLoading(false); })
      .catch((err: unknown) => { setError(err instanceof Error ? err.message : 'Error loading eligibility.'); setLoading(false); });
  }, [paperId, refreshCount]);

  const handleGrantException = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exceptionStudentId.trim()) { setGrantError('Student ID is required.'); return; }
    setGrantingException(true);
    setGrantError(null);
    try {
      await apiFetch(`/api/admin/exam-papers/${paperId}/eligibility`, {
        method: 'POST',
        body: { studentId: exceptionStudentId.trim(), exceptionReason: exceptionReason.trim() },
      });
      setExceptionStudentId('');
      setExceptionReason('');
      setLoading(true);
      setRefreshCount((n) => n + 1);
    } catch (err: unknown) {
      setGrantError(err instanceof Error ? err.message : 'Failed to grant exception.');
    } finally {
      setGrantingException(false);
    }
  }, [paperId, exceptionStudentId, exceptionReason]);

  const sourceLabel = (src: string) => {
    if (src === 'recital_attendance') return 'Recital';
    if (src === 'admin_exception') return 'Exception';
    return 'Automatic';
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FAF8F2] overflow-y-auto">
      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[#202923]">Exam Eligibility</h2>
          <Button variant="outline" size="sm" onClick={onClose}>
            <X className="w-4 h-4" /> Close
          </Button>
        </div>

        {loading && <InlineLoading message="Loading eligibility…" />}
        {error && (
          <div className="space-y-2" role="alert">
            <p className="text-sm text-[#B42318]">Unable to load eligibility information.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setLoading(true);
                setRefreshCount((count) => count + 1);
              }}
            >
              Try Again
            </Button>
          </div>
        )}

        {!loading && !error && rows.length === 0 && (
          <p className="text-sm text-[#737B75] text-center py-8">No eligible students found.</p>
        )}

        {rows.length > 0 && (
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl divide-y divide-[#E7E9E3]">
            {rows.map((row) => (
              <div key={row.studentId} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-[#202923]">{row.studentName}</p>
                  {row.exceptionReason && (
                    <p className="text-xs text-[#737B75] mt-0.5">{row.exceptionReason}</p>
                  )}
                </div>
                <span className="text-xs font-medium px-2 py-1 rounded bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]">
                  {sourceLabel(row.eligibilitySource)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#202923]">Grant Exception</h3>
          {grantError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{grantError}</span>
            </div>
          )}
          <form onSubmit={handleGrantException} className="space-y-3">
            <FieldWrapper label="Student ID" htmlFor="el-sid" required>
              <Input id="el-sid" value={exceptionStudentId} onChange={(e) => setExceptionStudentId(e.target.value)} placeholder="student-xxx" />
            </FieldWrapper>
            <FieldWrapper label="Exception Reason" htmlFor="el-reason">
              <Input id="el-reason" value={exceptionReason} onChange={(e) => setExceptionReason(e.target.value)} placeholder="Reason for exception" />
            </FieldWrapper>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={grantingException}>
                {grantingException ? 'Granting…' : 'Grant Exception'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
