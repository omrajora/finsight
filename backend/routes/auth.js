import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { OAuth2Client } from 'google-auth-library';
import { v4 as uuid } from 'uuid';
import User from '../models/User.js';
import { signToken, requireAuth, JWT_SECRET } from '../middleware/auth.js';
import { sendEmailWithTimeout, verificationEmailHtml, resetPasswordEmailHtml, isEmailConfigured } from '../utils/mailer.js';

const router = Router();
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null;

function publicUser(u) {
  return {
    id: u.id, name: u.name, email: u.email, monthlyIncome: u.monthly_income,
    currency: u.currency, emailVerified: !!u.email_verified, twofaEnabled: !!u.twofa_enabled,
    avatarUrl: u.avatar_url,
  };
}

// ---------- Register ----------
router.post('/register', async (req, res) => {
  const { name, email, password, monthlyIncome } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const id = uuid();
  const hash = bcrypt.hashSync(password, 10);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationExpires = new Date(Date.now() + 24 * 3600 * 1000);

  const user = await User.create({
    id, name, email: email.toLowerCase(), password_hash: hash, monthly_income: monthlyIncome || 0,
    verification_token: verificationToken, verification_expires: verificationExpires,
  });

  const link = `${APP_URL}/verify-email?token=${verificationToken}`;
  const emailResult = await sendEmailWithTimeout({
    to: email, subject: 'Verify your FinSight account',
    html: verificationEmailHtml(name, link),
  });

  const token = signToken(user);
  res.status(201).json({
    token, user: publicUser(user),
    emailDelivered: emailResult.delivered,
    ...(emailResult.delivered ? {} : { devVerifyLink: link }),
  });
});

// ---------- Email verification ----------
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ error: 'Missing token.' });
  const user = await User.findOne({ verification_token: token });
  if (!user) {
    return res.json({ ok: true, message: 'This link has already been used — if you registered recently, your email is likely already verified. Try signing in.' });
  }
  if (user.verification_expires && new Date(user.verification_expires) < new Date()) {
    return res.status(400).json({ error: 'Verification link expired. Please request a new one from Settings.' });
  }
  user.email_verified = true;
  user.verification_token = null;
  user.verification_expires = null;
  await user.save();
  res.json({ ok: true, message: 'Email verified successfully.' });
});

router.post('/resend-verification', requireAuth, async (req, res) => {
  const user = await User.findOne({ id: req.userId });
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.email_verified) return res.json({ ok: true, message: 'Already verified.' });
  const verificationToken = crypto.randomBytes(32).toString('hex');
  user.verification_token = verificationToken;
  user.verification_expires = new Date(Date.now() + 24 * 3600 * 1000);
  await user.save();
  const link = `${APP_URL}/verify-email?token=${verificationToken}`;
  const result = await sendEmailWithTimeout({ to: user.email, subject: 'Verify your FinSight account', html: verificationEmailHtml(user.name, link) });
  res.json({ ok: true, emailDelivered: result.delivered, ...(result.delivered ? {} : { devVerifyLink: link }) });
});

// ---------- Login ----------
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.twofa_enabled) {
    const pendingToken = jwt.sign({ id: user.id, pending2fa: true }, JWT_SECRET, { expiresIn: '10m' });
    return res.json({ requires2fa: true, pendingToken });
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// ---------- Forgot / reset password ----------
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.json({ ok: true, message: 'If that email exists, a reset link has been sent.' });

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.reset_token = resetToken;
  user.reset_token_expires = new Date(Date.now() + 3600 * 1000);
  await user.save();

  const link = `${APP_URL}/reset-password?token=${resetToken}`;
  const result = await sendEmailWithTimeout({ to: user.email, subject: 'Reset your FinSight password', html: resetPasswordEmailHtml(user.name, link) });
  res.json({ ok: true, message: 'If that email exists, a reset link has been sent.', emailDelivered: result.delivered, ...(result.delivered ? {} : { devResetLink: link }) });
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'Token and new password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const user = await User.findOne({ reset_token: token });
  if (!user) return res.status(400).json({ error: 'Invalid or already-used reset link.' });
  if (user.reset_token_expires && new Date(user.reset_token_expires) < new Date()) {
    return res.status(400).json({ error: 'Reset link expired. Please request a new one.' });
  }
  user.password_hash = bcrypt.hashSync(password, 10);
  user.reset_token = null;
  user.reset_token_expires = null;
  await user.save();
  res.json({ ok: true, message: 'Password updated. You can now sign in.' });
});

// ---------- Google login ----------
router.post('/google', async (req, res) => {
  if (!googleClient) {
    return res.status(501).json({ error: 'Google login is not configured on this server. Set GOOGLE_CLIENT_ID in backend/.env.' });
  }
  const { idToken } = req.body;
  if (!idToken) return res.status(400).json({ error: 'idToken is required.' });
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid Google token.' });
  }

  let user = await User.findOne({ google_id: payload.sub });
  if (!user) {
    user = await User.findOne({ email: payload.email.toLowerCase() });
    if (user) {
      user.google_id = payload.sub;
      user.avatar_url = payload.picture || null;
      user.email_verified = true;
      await user.save();
    } else {
      user = await User.create({
        id: uuid(), name: payload.name || payload.email, email: payload.email.toLowerCase(),
        google_id: payload.sub, avatar_url: payload.picture || null, email_verified: true,
      });
    }
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// ---------- 2FA ----------
router.post('/2fa/setup', requireAuth, async (req, res) => {
  const user = await User.findOne({ id: req.userId });
  const secret = speakeasy.generateSecret({ name: `FinSight (${user.email})` });
  user.twofa_secret = secret.base32;
  await user.save();
  QRCode.toDataURL(secret.otpauth_url, (err, qrDataUrl) => {
    if (err) return res.status(500).json({ error: 'Failed to generate QR code.' });
    res.json({ secret: secret.base32, qrCode: qrDataUrl });
  });
});

router.post('/2fa/enable', requireAuth, async (req, res) => {
  const { code } = req.body;
  const user = await User.findOne({ id: req.userId });
  if (!user.twofa_secret) return res.status(400).json({ error: 'Call /2fa/setup first.' });
  const verified = speakeasy.totp.verify({ secret: user.twofa_secret, encoding: 'base32', token: code, window: 1 });
  if (!verified) return res.status(400).json({ error: 'Invalid code. Check your authenticator app and try again.' });
  user.twofa_enabled = true;
  await user.save();
  res.json({ ok: true, message: 'Two-factor authentication enabled.' });
});

router.post('/2fa/disable', requireAuth, async (req, res) => {
  await User.updateOne({ id: req.userId }, { twofa_enabled: false, twofa_secret: null });
  res.json({ ok: true });
});

router.post('/2fa/verify-login', async (req, res) => {
  const { pendingToken, code } = req.body;
  if (!pendingToken || !code) return res.status(400).json({ error: 'pendingToken and code are required.' });
  let decoded;
  try {
    decoded = jwt.verify(pendingToken, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Login session expired. Please sign in again.' });
  }
  if (!decoded.pending2fa) return res.status(400).json({ error: 'Invalid session.' });
  const user = await User.findOne({ id: decoded.id });
  if (!user || !user.twofa_secret) return res.status(400).json({ error: 'Two-factor authentication is not set up.' });
  const verified = speakeasy.totp.verify({ secret: user.twofa_secret, encoding: 'base32', token: code, window: 1 });
  if (!verified) return res.status(401).json({ error: 'Invalid authentication code.' });
  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// ---------- Profile ----------
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findOne({ id: req.userId });
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user: publicUser(user) });
});

router.put('/me', requireAuth, async (req, res) => {
  const { name, monthlyIncome, currency } = req.body;
  const user = await User.findOne({ id: req.userId });
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (name !== undefined) user.name = name;
  if (monthlyIncome !== undefined) user.monthly_income = monthlyIncome;
  if (currency !== undefined) user.currency = currency;
  await user.save();
  res.json({ ok: true });
});

router.get('/email-status', (req, res) => {
  res.json({ configured: isEmailConfigured() });
});

export default router;