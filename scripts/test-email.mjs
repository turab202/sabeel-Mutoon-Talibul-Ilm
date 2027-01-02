import { Resend } from 'resend';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const resend = new Resend(process.env.RESEND_API_KEY);

const { data, error } = await resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'turabturqb@gmail.com',
  subject: 'SABEEL email test ✓',
  html: '<p>Email is working! The Resend key is active and connected.</p>',
});

if (error) {
  console.error('❌ Failed:', error);
} else {
  console.log('✓ Sent! Email ID:', data?.id);
  console.log('Note: onboarding@resend.dev only delivers to your Resend account email.');
  console.log('To send to all students, verify sabeelunnajaah.org in Resend dashboard.');
}
