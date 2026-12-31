'use client';

import { useRouter } from 'next/navigation';
import OnboardingFormBuilder from '@/components/admin/registration/OnboardingFormBuilder';

export default function NewOnboardingFormPage() {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-[#F7F5ED] py-8 px-4">
      <OnboardingFormBuilder
        mode="create"
        onSuccess={() => router.push('/admin/registration-forms')}
      />
    </div>
  );
}
