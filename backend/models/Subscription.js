import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const subscriptionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  merchant: { type: String, required: true },
  amount: { type: Number, required: true },
  cycle_days: { type: Number, default: 30 },
  next_renewal: { type: String, default: null },
  detected: { type: Boolean, default: true },
  active: { type: Boolean, default: true },
});

cleanJson(subscriptionSchema);

export default mongoose.model('Subscription', subscriptionSchema);
