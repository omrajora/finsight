import { Router } from 'express';
import Badge from '../models/Badge.js';
import { requireAuth } from '../middleware/auth.js';
import { checkAndAwardBadges } from '../utils/gamification.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  await checkAndAwardBadges(req.userId);
  const badges = await Badge.find({ user_id: req.userId }).sort({ earned_at: -1 });
  res.json({ badges });
});

export default router;
