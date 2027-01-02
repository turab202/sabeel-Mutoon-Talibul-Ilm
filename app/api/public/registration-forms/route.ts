import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';
import { listFormBatches } from '@/lib/registration-forms';
import { mergeRegistrationConfiguration } from '@/lib/registration-config';

export async function GET() {
  try {
    const now = Date.now();
    const forms = await db
      .select()
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.status, 'published'));

    const availableForms = await Promise.all(
      forms
        .filter(
          (form) =>
            (form.formType === 'new_admission' || form.formType === 'existing_student_onboarding') &&
            (!form.opensAt || now >= form.opensAt.getTime()) &&
            (!form.closesAt || now <= form.closesAt.getTime()),
        )
        .map(async (form) => {
          const batches = await listFormBatches(db, form.id);
          const openBatches = batches.filter(
            (batch) =>
              batch.status === 'enrolling' ||
              batch.status === 'active' ||
              batch.registrationOpen,
          );
          if (openBatches.length === 0) return null;

          return {
            id: form.id,
            slug: form.slug,
            title: form.title,
            description: form.description,
            instructions: form.instructions,
            formType: form.formType,
            configuration: mergeRegistrationConfiguration(form.configuration),
            batches: openBatches,
          };
        }),
    );

    return ok(availableForms.filter((form) => form !== null).sort((a, b) => {
      // new_admission always comes before existing_student_onboarding
      if (a!.formType === 'new_admission' && b!.formType !== 'new_admission') return -1;
      if (a!.formType !== 'new_admission' && b!.formType === 'new_admission') return 1;
      return 0;
    }));
  } catch (error) {
    return err(error);
  }
}
