import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const transactionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  amount: { type: Number, required: true },
  type: { type: String, default: 'expense' }, // expense | income
  category: { type: String, required: true },
  subcategory: { type: String, default: null },
  merchant: { type: String, default: null },
  location: { type: String, default: null },
  payment_method: { type: String, default: null },
  currency: { type: String, default: 'INR' },
  tags: { type: [String], default: [] },
  notes: { type: String, default: null },
  is_recurring: { type: Boolean, default: false },
  priority: { type: String, default: 'normal' },
  occurred_at: { type: String, required: true }, // ISO string, kept as string to match existing date-slicing logic
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

transactionSchema.index({ user_id: 1, occurred_at: -1 });

cleanJson(transactionSchema);

export default mongoose.model('Transaction', transactionSchema);
