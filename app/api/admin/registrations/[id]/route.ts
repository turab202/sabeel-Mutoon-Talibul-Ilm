import { createHash, randomBytes } from 'crypto';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { hashPassword, generateTempPassword } from '@/lib/auth';
import { sendWelcomeEmail } from '@/lib/email';

const APP_URL = process.env.APP_URL ?? 'https://sabeel-mutoon-talibul-ilm.vercel.app';

async function requireAdmin(request: Request) {
  const user = await getAuthUser(request);
  requireRole(user, 'admin');
  if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
  return user;
}

/** GET /api/admin/registrations/:id — full application detail */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const [app] = await db
      .select()
      .from(schema.registrationApplications)
      .where(eq(schema.registrationApplications.id, id))
      .limit(1);

    if (!app) throw new ApiError(404, 'Registration application not found');
    return ok(app);
  } catch (error) {
    return err(error);
  }
}

/**
 * PATCH /api/admin/registrations/:id
 *
 * body { action: 'approve' } — atomically creates or links a student account,
 *   creates the student profile, issues an activation token, and best-effort
 *   sends a welcome email.
 *
 * body { action: 'reject', reason?: string } — marks the application declined.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(request);
    const { id } = await params;

    const body = await request.json();
    const { action, reason } = body ?? {};

    if (action === 'reject') {
      const [updated] = await db
        .update(schema.registrationApplications)
        .set({
          status: 'declined',
          reviewerNotes: reason ?? null,
          reviewedBy: admin.sub,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.registrationApplications.id, id))
        .returning();
      if (!updated) throw new ApiError(404, 'Registration application not found');
      return ok(updated);
    }

    if (action !== 'approve') {
      throw new ApiError(400, "action must be 'approve' or 'reject'");
    }

    // === Approval flow — single DB transaction ===
    const result = await db.transaction(async (tx) => {
      // 1. Load the application
      const [app] = await tx
        .select()
        .from(schema.registrationApplications)
        .where(eq(schema.registrationApplications.id, id))
        .limit(1);
      if (!app) throw new ApiError(404, 'Registration application not found');

      // 2. Guard — already approved (user_id is set)
      if (app.userId) {
        throw new ApiError(409, 'This application has already been approved and an account exists');
      }

      const normalizedEmail = app.email.toLowerCase().trim();
      const batchId = app.preferredBatchId;
      if (!batchId) {
        throw new ApiError(422, 'Application has no preferred batch — cannot create student profile');
      }

      // 3. Find or create user
      const [existingUser] = await tx
        .select({ id: schema.users.id, email: schema.users.email, isActive: schema.users.isActive })
        .from(schema.users)
        .where(eq(schema.users.email, normalizedEmail))
        .limit(1);

      let userId: string;
      let isNewAccount = false;
      let tempPassword: string | null = null;

      if (existingUser) {
        userId = existingUser.id;
      } else {
        // 4. Create user with is_active=false — activated later via token
        isNewAccount = true;
        tempPassword = generateTempPassword();
        const passwordHash = await hashPassword(tempPassword);
        const [newUser] = await tx
          .insert(schema.users)
          .values({
            email: normalizedEmail,
            passwordHash,
            role: 'student',
            fullName: app.fullName,
            isActive: false,
          })
          .returning({ id: schema.users.id });
        userId = newUser.id;
      }

      // 5. Guard — avoid duplicate student_profiles for same user+batch
      const [existingProfile] = await tx
        .select({ id: schema.studentProfiles.id })
        .from(schema.studentProfiles)
        .where(
          and(
            eq(schema.studentProfiles.id, userId),
            eq(schema.studentProfiles.batchId, batchId),
          ),
        )
        .limit(1);

      if (!existingProfile) {
        // 6. Insert student profile — resolve recital group from registration preference
        //    recitalGroupPreference is stored as 'group_1'/'group_2'/'group_3'
        //    Map to real DB group by matching name 'Group 1'/'Group 2'/'Group 3'
        let recitalGroupId: string | null = null;
        if (app.recitalGroupPreference) {
          const groupNumber = app.recitalGroupPreference.replace('group_', '');
          const groupName = `Group ${groupNumber}`;
          const [matchedGroup] = await tx
            .select({ id: schema.recitalGroups.id })
            .from(schema.recitalGroups)
            .where(eq(schema.recitalGroups.name, groupName))
            .limit(1);
          recitalGroupId = matchedGroup?.id ?? null;
        }

        const today = new Date().toISOString().slice(0, 10);
        await tx.insert(schema.studentProfiles).values({
          id: userId,
          batchId,
          recitalGroupId,
          timeZone: app.timeZone,
          enrolledAt: today,
          status: 'active',
          phone: app.phone ?? null,
          gender: app.gender ?? null,
          country: app.country ?? null,
          nationality: app.nationality ?? null,
        });
      }

      // 7. Update application row
      const [updatedApp] = await tx
        .update(schema.registrationApplications)
        .set({
          status: 'accepted',
          userId,
          reviewedBy: admin.sub,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.registrationApplications.id, id))
        .returning();

      // 8. Generate activation token (sha256-hashed, 7-day expiry)
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await tx.insert(schema.accountActivationTokens).values({
        userId,
        tokenHash,
        expiresAt,
      });

      return { app: updatedApp, userId, isNewAccount, rawToken, tempPassword };
    });

    // 9. Best-effort welcome email (outside the transaction — not rolled back on failure)
    const activationLink = `${APP_URL}/activate?token=${result.rawToken}`;
    let emailSent = false;
    let emailError: string | null = null;
    try {
      await sendWelcomeEmail(
        result.app.email,
        result.app.fullName,
        result.tempPassword ?? '',
        'student',
        activationLink,
      );
      emailSent = true;
    } catch (e) {
      // Email failure is non-fatal — admin can share the link manually
      emailError = e instanceof Error ? e.message : String(e);
      console.error('[registration approve] welcome email failed:', emailError);
    }

    return ok({
      userId: result.userId,
      isNewAccount: result.isNewAccount,
      activationLink,
      emailSent,
      emailError,
    });
  } catch (error) {
    return err(error);
  }
}
