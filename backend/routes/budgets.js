import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';
import { recommendBudgets } from '../utils/analytics.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const budgets = await Budget.find({ user_id: req.userId, month });
  const withStatus = await Promise.all(budgets.map(async (b) => {
    const txs = await Transaction.find({
      user_id: req.userId, category: b.category, type: 'expense', occurred_at: new RegExp(`^${month}`),
    });
    const spent = txs.reduce((s, t) => s + t.amount, 0);
    return {
      ...b.toJSON(), spent, remaining: b.amount - spent,
      percentUsed: b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0,
    };
  }));
  res.json({ budgets: withStatus });
});

router.get('/recommendations', async (req, res) => {
  const transactions = await Transaction.find({ user_id: req.userId });
  res.json({ recommendations: recommendBudgets(transactions.map(t => t.toJSON())) });
});

router.post('/', async (req, res) => {
  const { category, amount, period, month } = req.body;
  if (!category || !amount) return res.status(400).json({ error: 'category and amount are required.' });
  const m = month || new Date().toISOString().slice(0, 7);
  const budget = await Budget.create({ id: uuid(), user_id: req.userId, category, period: period || 'monthly', amount, month: m });
  res.status(201).json({ budget });
});

router.put('/:id', async (req, res) => {
  const existing = await Budget.findOne({ id: req.params.id, user_id: req.userId });
  if (!existing) return res.status(404).json({ error: 'Budget not found.' });
  const { category, amount, period } = req.body;
  if (category !== undefined) existing.category = category;
  if (amount !== undefined) existing.amount = amount;
  if (period !== undefined) existing.period = period;
  await existing.save();
  res.json({ budget: existing });
});

router.delete('/:id', async (req, res) => {
  const result = await Budget.deleteOne({ id: req.params.id, user_id: req.userId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Budget not found.' });
  res.json({ ok: true });
});

export default router;
