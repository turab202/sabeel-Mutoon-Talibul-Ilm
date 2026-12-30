import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';
import { listFormBatches } from '@/lib/registration-forms';
import { mergeRegistrationConfiguration } from '@/lib/registration-config';

/**
 * Public registration form endpoint — no authentication.
 * Resolves a published form by slug together with its eligible batches so the
 * public /register/[slug] page can render the real registration experience.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;

    const [form] = await db
      .select()
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.slug, slug))
      .limit(1);

    if (!form || form.status !== 'published') {
      return ok({ error: 'Registration form not found' }, 404);
    }

    const now = Date.now();
    if (form.opensAt && now < form.opensAt.getTime()) {
      return ok({ error: 'Registration for this form has not opened yet' }, 410);
    }
    if (form.closesAt && now > form.closesAt.getTime()) {
      return ok({ error: 'Registration for this form is closed' }, 410);
    }

    const batches = await listFormBatches(db, form.id);

    return ok({
      id: form.id,
      slug: form.slug,
      title: form.title,
      description: form.description,
      instructions: form.instructions,
      formType: form.formType,
      status: form.status,
      opensAt: form.opensAt,
      closesAt: form.closesAt,
      configuration: mergeRegistrationConfiguration(form.configuration),
      batches,
    });
  } catch (error) {
    return err(error);
  }
}
