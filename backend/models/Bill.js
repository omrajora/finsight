import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const billSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  name: { type: String, required: true },
  amount: { type: Number, required: true },
  due_date: { type: String, required: true },
  is_paid: { type: Boolean, default: false },
  recurring: { type: Boolean, default: true },
});

cleanJson(billSchema);

export default mongoose.model('Bill', billSchema);
