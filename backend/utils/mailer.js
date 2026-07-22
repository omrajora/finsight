import nodemailer from 'nodemailer';

// Reads real SMTP credentials from environment variables. Works with Gmail
// (using an App Password), Outlook, or any SMTP provider (SendGrid, Resend, etc).
// See README.md "Setting up real email" for exact setup steps.
let transporter = null;
let configured = false;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    configured = false;
    return null;
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  configured = true;
  return transporter;
}

export function isEmailConfigured() {
  getTransporter();
  return configured;
}

export async function sendEmail({ to, subject, html }) {
  const t = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'FinSight <no-reply@finsight.ai>';
  if (!t) {
    console.log('\n=== EMAIL (SMTP not configured — printing instead) ===');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    console.log('=== END EMAIL ===\n');
    return { delivered: false };
  }
  await t.sendMail({ from, to, subject, html });
  return { delivered: true };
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