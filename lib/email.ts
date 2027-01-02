import nodemailer from 'nodemailer';

const APP_URL = process.env.APP_URL ?? 'https://sabeel-mutoon-talibul-ilm.vercel.app';
const DISPLAY_NAME = 'Sabeelun Najaah';

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error('GMAIL_USER or GMAIL_APP_PASSWORD is not set');
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

function from() {
  return `${DISPLAY_NAME} <${process.env.GMAIL_USER}>`;
}

/**
 * Send a password reset email.
 */
export async function sendPasswordResetEmail(to: string, rawToken: string): Promise<void> {
  const resetUrl = `${APP_URL}/reset-password?token=${rawToken}`;
  await getTransporter().sendMail({
    from: from(),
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
          This link expires in 1 hour. If you did not request a reset, ignore this email.
        </p>
        <p style="color:#737B75;font-size:12px">— Sabeelun Najaah Academic Office</p>
      </div>
    `,
  });
}

/**
 * Send a welcome email with temporary credentials to a new student or teacher.
 */
export async function sendWelcomeEmail(
  to: string,
  fullName: string,
  tempPassword: string,
  role: 'student' | 'teacher' | 'admin',
  activationUrl?: string
): Promise<void> {
  const roleLabel = role === 'student' ? 'Student' : role === 'teacher' ? 'Teacher' : 'Administrator';

  await getTransporter().sendMail({
    from: from(),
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
          </p>` : ''}
        </div>
        ${activationUrl ? `
        <p style="margin:0 0 24px">
          <a href="${activationUrl}"
             style="display:inline-block;background:#173D35;color:#fff;padding:12px 24px;
                    border-radius:8px;text-decoration:none;font-weight:600">
            Activate Your Account
          </a>
        </p>
        <p style="color:#525D56;margin:0 0 24px">
          Use the button above to activate your account and set your own password.
          The link expires in 7 days.
        </p>` : ''}
        <p style="color:#B42318;font-size:13px;font-weight:600">
          Please change your password after your first login.
        </p>
        <p style="color:#737B75;font-size:12px;margin-top:24px">
          — Sabeelun Najaah Academic Office
        </p>
      </div>
    `,
  });
}
