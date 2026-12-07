import {
  MOCK_APPLICATIONS,
  MOCK_BATCHES,
} from '@/services/mock/data';
import { RegistrationApplication } from '@/types/domain';

export interface CreateApplicationInput {
  fullName: string;
  email: string;
  phone: string;
  age?: string;
  gender?: 'female' | 'male';
  nationality?: string;
  country: string;
  timeZone: string;
  preferredBatchId: string;
  preferredBatchName?: string;
  recitalGroupPreference?: string;
  arabicReadingLevel: RegistrationApplication['arabicReadingLevel'];
  priorMutoonExperience: string;
  motivation?: string;
  weeklyCommitmentHours: string;
  agreedExpectations?: boolean;
  agreedPrivacyCovenant?: boolean;
}

export function generateApplicationReference(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `SN-2026-${num}`;
}

export const registrationService = {
  getInitialApplications(): RegistrationApplication[] {
    return MOCK_APPLICATIONS;
  },

  buildNewApplication(input: CreateApplicationInput): RegistrationApplication {
    const batch = MOCK_BATCHES.find((b) => b.id === input.preferredBatchId);
    const { preferredBatchName, ...rest } = input;
    return {
      id: `app-${Date.now()}`,
      referenceCode: generateApplicationReference(),
      ...rest,
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
      assignedBatchName: preferredBatchName ?? batch?.name,
      reviewerNotes:
        'Application received via SABEEL admissions. No WhatsApp salam voice note is required; our academic team will review your application within 3–5 days.',
    };
  },

  findApplication(
    applications: RegistrationApplication[],
    query: string
  ): RegistrationApplication | undefined {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return undefined;
    return applications.find(
      (app) =>
        app.referenceCode.toLowerCase() === normalized ||
        app.email.toLowerCase() === normalized
    );
  },
};
