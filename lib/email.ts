import { Resend } from 'resend';

const FROM_EMAIL = process.env.EMAIL_FROM ?? 'SABEEL <noreply@sabeelunnajaah.org>';
const APP_URL = process.env.APP_URL ?? 'https://sabeel-mutoon-talibul-ilm.vercel.app';

function getResend(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  return new Resend(key);
}

/**
 * Send a password reset email.
 * Called from /api/auth/forgot-password when a user requests a reset.
 */
export async function sendPasswordResetEmail(to: string, rawToken: string): Promise<void> {
  const resend = getResend();
  const resetUrl = `${APP_URL}/reset-password?token=${rawToken}`;

  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: 'Reset your SABEEL password',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
        <h2 style="color:#173D35;margin-bottom:8px">Reset your password</h2>
        <p style="color:#525D56;margin-bottom:24px">
          We received a request to reset the password for your SABEEL account.
          Click the button below to choose a new password.
        </p>
        <a href="${resetUrl}"
           style="display:inline-block;background:#173D35;color:#fff;padding:12px 24px;
                  border-radius:8px;text-decoration:none;font-weight:600">
          Reset Password
        </a>
        <p style="color:#737B75;font-size:12px;margin-top:24px">
          This link expires in 1 hour. If you did not request a password reset,
          you can safely ignore this email.
        </p>
        <p style="color:#737B75;font-size:12px">
          — Sabeelun Najaah Academic Office
        </p>
      </div>
    `,
  });
}

/**
 * Send a welcome email with temporary credentials to a new student or teacher.
 * Called when an admin creates a new user account.
 */
export async function sendWelcomeEmail(
  to: string,
  fullName: string,
  tempPassword: string,
  role: 'student' | 'teacher' | 'admin',
  activationUrl?: string
): Promise<void> {
  const resend = getResend();
  const roleLabel = role === 'student' ? 'Student' : role === 'teacher' ? 'Teacher' : 'Administrator';

  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: `Welcome to SABEEL — Your ${roleLabel} account is ready`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
        <h2 style="color:#173D35;margin-bottom:8px">As-salamu alaykum, ${fullName}</h2>
        <p style="color:#525D56;margin-bottom:16px">
          Your SABEEL ${roleLabel} account has been created for the
          Sabeelun Najaah Mutoon Talibul Ilm programme.
        </p>
        <div style="background:#F7F5ED;border-radius:8px;padding:16px;margin-bottom:24px">
          <p style="margin:0 0 8px;color:#202923;font-size:14px">
            <strong>Login URL:</strong>
            <a href="${APP_URL}/login" style="color:#173D35">${APP_URL}/login</a>
          </p>
          <p style="margin:0 0 8px;color:#202923;font-size:14px">
            <strong>Email:</strong> ${to}
          </p>
          ${tempPassword ? `
          <p style="margin:0;color:#202923;font-size:14px">
            <strong>Temporary password:</strong>
            <code style="background:#E7E9E3;padding:2px 6px;border-radius:4px">${tempPassword}</code>
          </p>
          `.trim() : ''}
        </div>
        ${
          activationUrl
            ? `
        <p style="margin:0 0 24px">
          <a href="${activationUrl}"
             style="display:inline-block;background:#173D35;color:#fff;padding:12px 24px;
                    border-radius:8px;text-decoration:none;font-weight:600">
            Activate Your Account
          </a>
        </p>
        <p style="color:#525D56;margin:0 0 24px">
          Use the button above to activate your account and choose your own password.
          The link expires in 7 days.
        </p>
        `
            : ''
        }
        <p style="color:#B42318;font-size:13px;font-weight:600">
          Please change your password immediately after your first login.
        </p>
        <p style="color:#737B75;font-size:12px;margin-top:24px">
          — Sabeelun Najaah Academic Office
        </p>
      </div>
    `,
  });
}
