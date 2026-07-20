import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const budgetSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  category: { type: String, required: true },
  period: { type: String, default: 'monthly' },
  amount: { type: Number, required: true },
  month: { type: String, required: true }, // YYYY-MM
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

cleanJson(budgetSchema);

export default mongoose.model('Budget', budgetSchema);
