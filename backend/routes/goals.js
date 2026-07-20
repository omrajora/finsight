import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import Goal from '../models/Goal.js';
import { requireAuth } from '../middleware/auth.js';
import { checkAndAwardBadges } from '../utils/gamification.js';

const router = Router();
router.use(requireAuth);

function withProgress(g) {
  const obj = g.toJSON ? g.toJSON() : g;
  return { ...obj, progressPercent: obj.target_amount > 0 ? Math.min(100, Math.round((obj.current_amount / obj.target_amount) * 100)) : 0 };
}

router.get('/', async (req, res) => {
  const goals = await Goal.find({ user_id: req.userId }).sort({ created_at: -1 });
  res.json({ goals: goals.map(withProgress) });
});

router.post('/', async (req, res) => {
  const { name, targetAmount, currentAmount, targetDate } = req.body;
  if (!name || !targetAmount) return res.status(400).json({ error: 'name and targetAmount are required.' });
  const goal = await Goal.create({ id: uuid(), user_id: req.userId, name, target_amount: targetAmount, current_amount: currentAmount || 0, target_date: targetDate || null });
  res.status(201).json({ goal: withProgress(goal) });
});

router.put('/:id', async (req, res) => {
  const existing = await Goal.findOne({ id: req.params.id, user_id: req.userId });
  if (!existing) return res.status(404).json({ error: 'Goal not found.' });
  const { name, targetAmount, currentAmount, targetDate } = req.body;
  if (name !== undefined) existing.name = name;
  if (targetAmount !== undefined) existing.target_amount = targetAmount;
  if (currentAmount !== undefined) existing.current_amount = currentAmount;
  if (targetDate !== undefined) existing.target_date = targetDate;
  await existing.save();
  const newBadges = await checkAndAwardBadges(req.userId);
  res.json({ goal: withProgress(existing), newBadges });
});

router.delete('/:id', async (req, res) => {
  const result = await Goal.deleteOne({ id: req.params.id, user_id: req.userId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Goal not found.' });
  res.json({ ok: true });
});

export default router;
