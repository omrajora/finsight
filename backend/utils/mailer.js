import nodemailer from 'nodemailer';
import { Resend } from 'resend';

// Two ways to send real email, tried in order:
//  1. Resend (HTTP API, not SMTP) — works even on hosts that block outbound
//     SMTP ports, which some free-tier hosts do. Set RESEND_API_KEY.
//  2. SMTP (Gmail App Password, etc.) — set SMTP_HOST/PORT/USER/PASS.
// If neither is configured, emails are printed to the server console instead
// (with a fully working link), so the app still runs without any setup.
let transporter = null;
let smtpConfigured = false;
let resendClient = null;

function getResend() {
  if (resendClient) return resendClient;
  if (!process.env.RESEND_API_KEY) return null;
  resendClient = new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    smtpConfigured = false;
    return null;
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  smtpConfigured = true;
  return transporter;
}

export function isEmailConfigured() {
  getTransporter();
  return !!getResend() || smtpConfigured;
}

export async function sendEmail({ to, subject, html }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'FinSight <onboarding@resend.dev>';

  const resend = getResend();
  if (resend) {
    try {
      const result = await resend.emails.send({ from, to, subject, html });
      if (result.error) throw new Error(result.error.message || 'Resend send failed');
      return { delivered: true, via: 'resend' };
    } catch (err) {
      console.error('Resend send failed, falling back to SMTP if configured:', err.message);
    }
  }

  const t = getTransporter();
  if (!t) {
    console.log('\n=== EMAIL (no email service configured — printing instead) ===');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    console.log('=== END EMAIL ===\n');
    return { delivered: false };
  }
  await t.sendMail({ from, to, subject, html });
  return { delivered: true, via: 'smtp' };
}

// Some free hosts (e.g. Render's free tier network) can silently hang or
// heavily delay outbound SMTP connections. This wrapper guarantees a result
// within `timeoutMs` either way, so the HTTP request never hangs — if the
// timeout wins, the email may still arrive a bit later in the background,
// but the caller gets a fast "not confirmed delivered" result and can show
// a fallback link immediately instead of leaving the user staring at a
// spinner forever.
export function sendEmailWithTimeout(params, timeoutMs = 6000) {
  return Promise.race([
    sendEmail(params),
    new Promise((resolve) => setTimeout(() => resolve({ delivered: false, timedOut: true }), timeoutMs)),
  ]).catch(() => ({ delivered: false }));
}

export function verificationEmailHtml(name, link) {
  return `<div style="font-family:sans-serif;max-width:480px;margin:auto">
    <h2 style="color:#0d1410">Welcome to FinSight, ${escapeHtml(name)}</h2>
    <p>Confirm your email address to activate your account.</p>
    <p><a href="${link}" style="background:#d4a657;color:#0d1410;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600">Verify Email</a></p>
    <p style="color:#888;font-size:12px">Or paste this link: ${link}</p>
    <p style="color:#888;font-size:12px">This link expires in 24 hours.</p>
  </div>`;
}

export function resetPasswordEmailHtml(name, link) {
  return `<div style="font-family:sans-serif;max-width:480px;margin:auto">
    <h2 style="color:#0d1410">Password reset request</h2>
    <p>Hi ${escapeHtml(name)}, click below to reset your FinSight password.</p>
    <p><a href="${link}" style="background:#d4a657;color:#0d1410;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600">Reset Password</a></p>
    <p style="color:#888;font-size:12px">Or paste this link: ${link}</p>
    <p style="color:#888;font-size:12px">This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
  </div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}