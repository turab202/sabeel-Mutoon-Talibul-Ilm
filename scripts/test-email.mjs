import nodemailer from 'nodemailer';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

try {
  const info = await transporter.sendMail({
    from: `Sabeelun Najaah <${process.env.GMAIL_USER}>`,
    to: process.env.GMAIL_USER, // send to self as a test
    subject: 'SABEEL email test ✓',
    html: `
      <div style="font-family:sans-serif;padding:24px">
        <h2 style="color:#173D35">As-salamu alaykum!</h2>
        <p>This is a test email from SABEEL platform.</p>
        <p>Sender name: <strong>Sabeelun Najaah</strong></p>
        <p>Students will see this name in their inbox.</p>
      </div>
    `,
  });
  console.log('✓ Email sent successfully! Message ID:', info.messageId);
  console.log('✓ Students will see: From: Sabeelun Najaah');
} catch (err) {
  console.error('✗ Failed:', err.message);
}
