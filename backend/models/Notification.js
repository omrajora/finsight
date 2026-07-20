import mongoose from 'mongoose';
import { cleanJson } from './plugin.js';

const notificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  user_id: { type: String, required: true, index: true },
  type: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

cleanJson(notificationSchema);

export default mongoose.model('Notification', notificationSchema);
