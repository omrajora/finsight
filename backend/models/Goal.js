import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const goalSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  name: { type: String, required: true },
  target_amount: { type: Number, required: true },
  current_amount: { type: Number, default: 0 },
  target_date: { type: String, default: null },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

cleanJson(goalSchema);

export default mongoose.model('Goal', goalSchema);
