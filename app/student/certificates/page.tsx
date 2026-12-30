'use client';

import React, { useState } from 'react';
import { Award, Download, ExternalLink, Printer } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentCertificates } from '@/hooks/student/useStudentCertificates';
import { downloadCertificatePdf } from '@/lib/certificatePdf';
import type { ApiIssuedCertificateRow } from '@/types/api';

export default function StudentCertificatesPage() {
  const certificates = useStudentCertificates();
  const [preview, setPreview] = useState<ApiIssuedCertificateRow | null>(null);

  if (certificates.isLoading) return <QuerySkeleton />;
  if (certificates.isError) return <QueryError error={certificates.error} />;

  const rows = certificates.data ?? [];
  if (rows.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          title="No certificates yet"
          description="Certificates will appear here after an administrator issues and publishes them."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <p className="text-xs text-[#737B75]">My Learning</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">My Certificates</h1>
        <p className="mt-1 text-sm text-[#525D56]">View, download, print and verify your official certificates.</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((cert) => (
          <Card key={cert.id} className="overflow-hidden p-0">
            <button
              type="button"
              onClick={() => setPreview(cert)}
              className="flex w-full items-center gap-3 border-b border-[#E7E9E3] bg-[#FDFBF5] p-5 text-left"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#173D35] text-[#C6A66B]">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-[#173D35]">{cert.templateTitleEn}</p>
                <p className="text-xs text-[#737B75]">{cert.certificateNumber}</p>
              </div>
            </button>
            <div className="space-y-2 p-5 text-sm">
              <p><span className="text-[#737B75]">Program:</span> {cert.programNameSnapshot}</p>
              <p><span className="text-[#737B75]">Batch:</span> {cert.batchNameSnapshot}</p>
              <p><span className="text-[#737B75]">Issue date:</span> {cert.issueDate}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button onClick={() => downloadCertificatePdf(cert)}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download PDF</span>
                </Button>
                <Button variant="secondary" onClick={() => setPreview(cert)}>Preview</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.templateName ?? 'Certificate preview'} size="lg">
        {preview && (
          <div className="space-y-5">
            <div className="aspect-[1.414/1] rounded-lg border-8 border-double border-[#C6A66B] bg-[#FDFBF5] p-8 text-center">
              <p className="text-sm font-semibold tracking-[0.2em] text-[#173D35]">SABEELUN NAJAAH</p>
              <p dir="rtl" className="mt-8 text-2xl text-[#C6A66B]">{preview.templateTitleAr}</p>
              <p className="mt-3 text-xl font-semibold text-[#173D35]">{preview.templateTitleEn}</p>
              <p className="mt-8 text-xs text-[#737B75]">This is to certify that</p>
              <p className="mt-3 text-2xl font-semibold text-[#173D35]">{preview.studentNameSnapshot}</p>
              <p className="mt-5 text-sm text-[#525D56]">has successfully completed the requirements of</p>
              <p className="mt-2 font-semibold text-[#173D35]">{preview.programNameSnapshot}</p>
              <p className="mt-6 text-xs text-[#737B75]">{preview.certificateNumber} · {preview.issueDate}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <a href={`/verify/${preview.certificateNumber}`} target="_blank" rel="noreferrer">
                <Button variant="secondary">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Verify</span>
                </Button>
              </a>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print</span>
              </Button>
              <Button onClick={() => downloadCertificatePdf(preview)}>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download PDF</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
