import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function rangeFor(period) {
  const now = new Date();
  let from;
  if (period === 'weekly') from = new Date(now.getTime() - 7 * 86400000);
  else if (period === 'monthly') from = new Date(now.getFullYear(), now.getMonth(), 1);
  else if (period === 'quarterly') from = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  else if (period === 'yearly') from = new Date(now.getFullYear(), 0, 1);
  else from = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: from.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
}

router.get('/:period', async (req, res) => {
  const { period } = req.params;
  const { from, to } = rangeFor(period);
  const txs = (await Transaction.find({ user_id: req.userId, occurred_at: { $gte: from, $lte: to } }).sort({ occurred_at: 1 })).map(t => t.toJSON());
  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const byCategory = {};
  for (const t of txs.filter((t) => t.type === 'expense')) byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  res.json({
    period, from, to,
    summary: { income, expense, net: income - expense, transactionCount: txs.length },
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    transactions: txs,
  });
});

router.get('/:period/export.csv', async (req, res) => {
  const { period } = req.params;
  const { from, to } = rangeFor(period);
  const txs = await Transaction.find({ user_id: req.userId, occurred_at: { $gte: from, $lte: to } }).sort({ occurred_at: 1 });
  const header = 'Date,Type,Category,Subcategory,Merchant,Amount,PaymentMethod,Notes\n';
  const rows = txs.map((t) =>
    [t.occurred_at, t.type, t.category, t.subcategory || '', t.merchant || '', t.amount, t.payment_method || '', (t.notes || '').replace(/,/g, ';')].join(',')
  ).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="finsight-${period}-report.csv"`);
  res.send(header + rows);
});

export default router;
