'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Award, CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface VerificationResult {
  valid: boolean;
  status: string;
  certificateNumber: string;
  studentName?: string;
  programName?: string;
  batchName?: string;
  titleEn?: string;
  issueDate?: string;
  issuingInstitution?: string;
  revokedAt?: string | null;
  revocationReason?: string | null;
  message: string;
}

export default function PublicCertificateVerificationPage() {
  const params = useParams<{ number: string }>();
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const number = Array.isArray(params.number) ? params.number[0] : params.number;
    if (!number) return;
    void fetch(`/api/public/certificates/${encodeURIComponent(number)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Verification service unavailable');
        return response.json() as Promise<VerificationResult>;
      })
      .then(setResult)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Verification failed'));
  }, [params.number]);

  return (
    <main className="min-h-screen bg-[#F4F3EE] px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Card className="p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#173D35] text-[#C6A66B]">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs tracking-[0.2em] text-[#737B75]">SABEELUN NAJAAH</p>
              <h1 className="font-display text-2xl font-semibold text-[#173D35]">Certificate Verification</h1>
            </div>
          </div>

          {!result && !error && <p className="text-sm text-[#525D56]">Verifying certificate...</p>}
          {error && (
            <div className="flex items-center gap-3 rounded-lg border border-[#F0C7C3] bg-[#FDF3F2] p-4 text-[#B42318]">
              <XCircle className="h-5 w-5" /><p>{error}</p>
            </div>
          )}
          {result && (
            <>
              <div className={`flex items-start gap-3 rounded-lg border p-4 ${result.valid ? 'border-[#C2DFD2] bg-[#EFF7F3] text-[#1E6B4B]' : 'border-[#F0C7C3] bg-[#FDF3F2] text-[#B42318]'}`}>
                {result.valid ? <CheckCircle2 className="mt-0.5 h-5 w-5" /> : <XCircle className="mt-0.5 h-5 w-5" />}
                <div>
                  <p className="font-semibold">{result.valid ? 'Authentic Certificate' : 'Certificate Not Valid'}</p>
                  <p className="mt-1 text-sm">{result.message}</p>
                </div>
              </div>

              {result.status !== 'not_found' && (
                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Detail label="Certificate ID" value={result.certificateNumber} />
                  {result.studentName && <Detail label="Student" value={result.studentName} />}
                  {result.programName && <Detail label="Program" value={result.programName} />}
                  {result.batchName && <Detail label="Batch" value={result.batchName} />}
                  {result.issueDate && <Detail label="Issue date" value={result.issueDate} />}
                  {result.issuingInstitution && <Detail label="Issuing institution" value={result.issuingInstitution} />}
                  <Detail label="Status" value={result.status} />
                </dl>
              )}

              {result.revocationReason && (
                <div className="mt-6 rounded-lg border border-[#E7E9E3] p-4">
                  <p className="text-xs text-[#737B75]">Revocation reason</p>
                  <p className="mt-1 text-sm text-[#202923]">{result.revocationReason}</p>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-[#E7E9E3] pb-3">
      <dt className="text-xs text-[#737B75]">{label}</dt>
      <dd className="mt-1 font-medium text-[#202923]">{value}</dd>
    </div>
  );
}
