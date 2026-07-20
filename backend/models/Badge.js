import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const badgeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  code: { type: String, required: true },
  label: { type: String, required: true },
}, { timestamps: { createdAt: 'earned_at', updatedAt: false } });

badgeSchema.index({ user_id: 1, code: 1 }, { unique: true });

cleanJson(badgeSchema);

export default mongoose.model('Badge', badgeSchema);
