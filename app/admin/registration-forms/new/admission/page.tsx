'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import AdmissionFormBuilder from '@/components/admin/registration/AdmissionFormBuilder';

export default function NewAdmissionFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const batchId = searchParams.get('batchId') ?? undefined;
  return (
    <div className="min-h-screen bg-[#F7F5ED] py-8 px-4">
      <AdmissionFormBuilder
        mode="create"
        initialBatchId={batchId}
        onSuccess={() => router.push('/admin/registration-forms')}
      />
    </div>
  );
}
