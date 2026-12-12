import React from 'react';
import Link from 'next/link';
import { CheckCircle2, XCircle } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';

export default function ResultsScreen({
  score,
  percentage,
  passed,
  totalMarks,
  onBack,
}: {
  score: number;
  percentage: number;
  passed: boolean;
  totalMarks: string;
  onBack: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto text-center space-y-6 py-12 px-4">
      {passed ? (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#EFF7F3] border border-[#C2DFD2] mx-auto">
          <CheckCircle2 className="w-8 h-8 text-[#1E6B4B]" aria-hidden="true" />
        </div>
      ) : (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FDF3F2] border border-[#F0C7C3] mx-auto">
          <XCircle className="w-8 h-8 text-[#B42318]" aria-hidden="true" />
        </div>
      )}

      <div className="space-y-2">
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          {passed ? 'Congratulations!' : 'Examination Complete'}
        </h1>
        <p className="text-sm text-[#525D56]">
          {passed
            ? 'You have passed this examination. Well done!'
            : 'You did not meet the passing threshold this time. Keep studying and try again.'}
        </p>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-[#737B75]">Score</span>
          <span className="text-lg font-semibold font-mono-tabular text-[#202923]">
            {score} / {totalMarks}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-[#737B75]">Percentage</span>
          <span className="text-lg font-semibold font-mono-tabular text-[#202923]">
            {percentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-[#737B75]">Result</span>
          <StatusBadge status={passed ? 'pass' : 'fail'} />
        </div>
      </div>

      {!passed && (
        <div className="bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg px-4 py-3 text-sm text-[#B4690E] text-left">
          Review the material and speak with your teacher before attempting again.
        </div>
      )}

      <div className="flex gap-3 justify-center">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Link
          href="/student/examinations"
          className="inline-flex items-center justify-center h-10 px-5 text-sm font-medium rounded-lg bg-[#173D35] text-[#FFFFFF] hover:bg-[#12312A]"
        >
          All Examinations
        </Link>
      </div>
    </div>
  );
}
