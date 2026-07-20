import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { requireAuth } from '../middleware/auth.js';
import { generateInsights, forecastExpense, detectAnomalies } from '../utils/analytics.js';

const router = Router();
router.use(requireAuth);

router.get('/insights', async (req, res) => {
  const txs = (await Transaction.find({ user_id: req.userId })).map(t => t.toJSON());
  const month = new Date().toISOString().slice(0, 7);
  const budgets = (await Budget.find({ user_id: req.userId, month })).map(b => b.toJSON());
  res.json({ insights: generateInsights(txs, budgets) });
});

router.get('/predictions', async (req, res) => {
  const txs = (await Transaction.find({ user_id: req.userId })).map(t => t.toJSON());
  const forecast = forecastExpense(txs);
  res.json({ forecast });
});

router.get('/anomalies', async (req, res) => {
  const cutoff = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  const txs = (await Transaction.find({ user_id: req.userId, occurred_at: { $gte: cutoff } })).map(t => t.toJSON());
  res.json({ anomalies: detectAnomalies(txs) });
});

export default router;
