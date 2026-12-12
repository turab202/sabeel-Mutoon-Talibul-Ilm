'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';

interface ResultRow {
  sessionId: string;
  studentName: string;
  score: number | string;
  percentage: number | string;
  passed: boolean;
  status: string;
  submittedAt: string | null;
}

interface Props {
  paperId: string;
  onClose(): void;
}

export function ResultsPanel({ paperId, onClose }: Props) {
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/admin/exam-papers/${paperId}/results`)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load results.');
        return r.json();
      })
      .then((data) => setRows(Array.isArray(data) ? data : data.results ?? []))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Error loading results.'))
      .finally(() => setLoading(false));
  }, [paperId]);

  return (
    <div className="fixed inset-0 z-50 bg-[#FAF8F2] overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[#202923]">Exam Results</h2>
          <Button variant="outline" size="sm" onClick={onClose}>
            <X className="w-4 h-4" /> Close
          </Button>
        </div>

        {loading && <p className="text-sm text-[#737B75]">Loading results…</p>}
        {error && <p className="text-sm text-[#B42318]">{error}</p>}

        {!loading && !error && rows.length === 0 && (
          <p className="text-sm text-[#737B75] text-center py-12">No results available yet.</p>
        )}

        {rows.length > 0 && (
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF8F2] border-b border-[#E7E9E3]">
                <tr>
                  {['Student', 'Score', '%', 'Pass/Fail', 'Status', 'Submitted'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[#525D56] uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9E3]">
                {rows.map((row) => (
                  <tr key={row.sessionId} className="hover:bg-[#FAF8F2] transition-colors">
                    <td className="px-4 py-3 font-medium text-[#202923]">{row.studentName}</td>
                    <td className="px-4 py-3 text-[#525D56] font-mono-tabular">{row.score}</td>
                    <td className="px-4 py-3 text-[#525D56] font-mono-tabular">{row.percentage}%</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.passed ? 'pass' : 'fail'} />
                    </td>
                    <td className="px-4 py-3 text-[#525D56]">{row.status}</td>
                    <td className="px-4 py-3 text-[#737B75] text-xs">{row.submittedAt ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
