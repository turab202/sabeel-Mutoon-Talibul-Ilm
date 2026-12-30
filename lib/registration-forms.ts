import { eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

export const REGISTRATION_FORM_TYPES = ['existing_student_onboarding', 'new_admission'] as const;
export type RegistrationFormType = (typeof REGISTRATION_FORM_TYPES)[number];

/** Batch columns exposed alongside a registration form (public payload). */
export const FORM_BATCH_COLUMNS = {
  id: schema.batches.id,
  code: schema.batches.code,
  name: schema.batches.name,
  level: schema.batches.level,
  status: schema.batches.status,
  registrationOpen: schema.batches.registrationOpen,
  timeZone: schema.batches.timeZone,
  audienceRestriction: schema.batches.audienceRestriction,
  registrationDeadline: schema.batches.registrationDeadline,
  supervisors: schema.batches.supervisors,
  summary: schema.batches.summary,
  curriculumTexts: schema.batches.curriculumTexts,
  recitalSlotOptions: schema.batches.recitalSlotOptions,
  bannerImageUrl: schema.batches.bannerImageUrl,
  startDate: schema.batches.startDate,
} as const;

/**
 * Both the plain client and a transaction handle expose the same query surface,
 * so helpers accept either. The cast keeps drizzle's generated types happy.
 */
type DbLike = { select: typeof db['select'] };

function asClient(client: DbLike): typeof db {
  return client as unknown as typeof db;
}

export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'registration-form';
}

export async function generateUniqueSlug(client: DbLike, base: string): Promise<string> {
  const c = asClient(client);
  const root = slugify(base);
  let slug = root;
  for (let attempt = 0; attempt < 10; attempt++) {
    const [existing] = await c
      .select({ id: schema.registrationForms.id })
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.slug, slug))
      .limit(1);
    if (!existing) return slug;
    slug = `${root}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/** Eligible batches linked to a form, ordered by batch code. */
export async function listFormBatches(client: DbLike, formId: string) {
  const c = asClient(client);
  return c
    .select(FORM_BATCH_COLUMNS)
    .from(schema.registrationFormBatches)
    .innerJoin(schema.batches, eq(schema.registrationFormBatches.batchId, schema.batches.id))
    .where(eq(schema.registrationFormBatches.formId, formId));
}

/** Validate that every id references an existing batch. */
export async function batchesExist(client: DbLike, batchIds: string[]): Promise<boolean> {
  if (batchIds.length === 0) return true;
  const c = asClient(client);
  const rows = await c
    .select({ id: schema.batches.id })
    .from(schema.batches)
    .where(inArray(schema.batches.id, batchIds));
  return rows.length === new Set(batchIds).size;
}

/** Normalise an optional admin-supplied date/datetime value to 'YYYY-MM-DD' or null. */
export function toDateOnly(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value).slice(0, 10);
}

/** Normalise an optional admin-supplied timestamp value ('YYYY-MM-DDTHH:mm') to Date or null. */
export function toTimestamp(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}
