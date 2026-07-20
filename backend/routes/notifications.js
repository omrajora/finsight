import { Router } from 'express';
import Notification from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';
import { generateNotifications } from '../utils/notifications.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  await generateNotifications(req.userId);
  const notifs = await Notification.find({ user_id: req.userId }).sort({ created_at: -1 }).limit(50);
  res.json({ notifications: notifs.map(n => ({ ...n.toJSON(), read: !!n.read })) });
});

router.put('/:id/read', async (req, res) => {
  await Notification.updateOne({ id: req.params.id, user_id: req.userId }, { read: true });
  res.json({ ok: true });
});

router.put('/read-all', async (req, res) => {
  await Notification.updateMany({ user_id: req.userId }, { read: true });
  res.json({ ok: true });
});

export default router;
