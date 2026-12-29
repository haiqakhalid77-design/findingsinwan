import 'server-only';
import nodemailer from 'nodemailer';

/** 'sent' when SMTP_URL is set. In development without it, the link is printed in the server terminal. */
export async function sendReset(to: string, link: string): Promise<'sent' | 'printed'> {
  if (process.env.SMTP_URL) {
    await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM || 'Wild Frontier <no-reply@localhost>', to, subject: 'Reset your Wild Frontier password', text: `Open this link within 30 minutes to choose a new password:\n\n${link}\n\nIf you didn't ask for this, you can ignore it.` });
    return 'sent';
  }
  console.log(`\n[Wild Frontier] Password reset link (no SMTP_URL set):\n${link}\n`); return 'printed';
}
export const mailReady = () => !!process.env.SMTP_URL || process.env.NODE_ENV !== 'production';
