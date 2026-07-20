import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password_hash: { type: String, default: null },
  currency: { type: String, default: 'INR' },
  monthly_income: { type: Number, default: 0 },
  google_id: { type: String, default: null, unique: true, sparse: true },
  avatar_url: { type: String, default: null },
  email_verified: { type: Boolean, default: false },
  verification_token: { type: String, default: null },
  verification_expires: { type: Date, default: null },
  reset_token: { type: String, default: null },
  reset_token_expires: { type: Date, default: null },
  twofa_secret: { type: String, default: null },
  twofa_enabled: { type: Boolean, default: false },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

cleanJson(userSchema);

export default mongoose.model('User', userSchema);
