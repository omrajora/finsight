import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

async function getTxs(userId, from, to) {
  const filter = { user_id: userId, type: 'expense' };
  if (from || to) {
    filter.occurred_at = {};
    if (from) filter.occurred_at.$gte = from;
    if (to) filter.occurred_at.$lte = to;
  }
  const rows = await Transaction.find(filter);
  return rows.map(r => r.toJSON());
}

router.get('/category', async (req, res) => {
  const { from, to } = req.query;
  const txs = await getTxs(req.userId, from, to);
  const byCat = {};
  for (const t of txs) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  const total = Object.values(byCat).reduce((a, b) => a + b, 0);
  const result = Object.entries(byCat)
    .map(([category, amount]) => ({ category, amount, percent: total ? Math.round((amount / total) * 1000) / 10 : 0 }))
    .sort((a, b) => b.amount - a.amount);
  res.json({ categories: result, total });
});

router.get('/monthly-comparison', async (req, res) => {
  const now = new Date();
  const thisMonth = now.toISOString().slice(0, 7);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);
  const txs = await getTxs(req.userId);
  const byMonthCat = {};
  for (const t of txs) {
    const m = t.occurred_at.slice(0, 7);
    if (m !== thisMonth && m !== lastMonth) continue;
    byMonthCat[m] = byMonthCat[m] || {};
    byMonthCat[m][t.category] = (byMonthCat[m][t.category] || 0) + t.amount;
  }
  const cats = new Set([...Object.keys(byMonthCat[thisMonth] || {}), ...Object.keys(byMonthCat[lastMonth] || {})]);
  const comparison = [...cats].map((category) => {
    const current = (byMonthCat[thisMonth] || {})[category] || 0;
    const previous = (byMonthCat[lastMonth] || {})[category] || 0;
    const growth = previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : (current > 0 ? 100 : 0);
    return { category, current, previous, growthPercent: growth };
  }).sort((a, b) => b.current - a.current);
  res.json({ thisMonth, lastMonth, comparison });
});

router.get('/heatmap', async (req, res) => {
  const { from, to } = req.query;
  const txs = await getTxs(req.userId, from, to);
  const byDay = { Sunday: 0, Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0 };
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (const t of txs) byDay[days[new Date(t.occurred_at).getDay()]] += t.amount;
  const maxDay = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  res.json({ byDay, highestSpendingDay: maxDay ? maxDay[0] : null });
});

router.get('/time-of-day', async (req, res) => {
  const { from, to } = req.query;
  const txs = await getTxs(req.userId, from, to);
  const buckets = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
  for (const t of txs) {
    const hour = new Date(t.occurred_at).getHours();
    if (hour >= 5 && hour < 12) buckets.Morning += t.amount;
    else if (hour >= 12 && hour < 17) buckets.Afternoon += t.amount;
    else if (hour >= 17 && hour < 21) buckets.Evening += t.amount;
    else buckets.Night += t.amount;
  }
  res.json({ buckets });
});

router.get('/merchants', async (req, res) => {
  const { from, to } = req.query;
  const txs = await getTxs(req.userId, from, to);
  const byMerchant = {};
  for (const t of txs) {
    if (!t.merchant) continue;
    byMerchant[t.merchant] = (byMerchant[t.merchant] || 0) + t.amount;
  }
  const result = Object.entries(byMerchant).map(([merchant, amount]) => ({ merchant, amount })).sort((a, b) => b.amount - a.amount).slice(0, 15);
  res.json({ merchants: result });
});

router.get('/payment-methods', async (req, res) => {
  const { from, to } = req.query;
  const txs = await getTxs(req.userId, from, to);
  const byMethod = {};
  for (const t of txs) {
    const key = t.payment_method || 'Unknown';
    byMethod[key] = (byMethod[key] || 0) + t.amount;
  }
  res.json({ methods: Object.entries(byMethod).map(([method, amount]) => ({ method, amount })).sort((a, b) => b.amount - a.amount) });
});

export default router;
