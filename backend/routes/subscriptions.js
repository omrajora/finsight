import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.post('/detect', async (req, res) => {
  const txs = await Transaction.find({ user_id: req.userId, type: 'expense', merchant: { $ne: null } }).sort({ occurred_at: 1 });
  const byMerchant = {};
  for (const t of txs) {
    byMerchant[t.merchant] = byMerchant[t.merchant] || [];
    byMerchant[t.merchant].push(t);
  }
  let detectedCount = 0;
  for (const [merchant, list] of Object.entries(byMerchant)) {
    if (list.length < 2) continue;
    const amounts = list.map((t) => t.amount);
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const consistent = amounts.every((a) => Math.abs(a - avg) / avg < 0.15);
    const dates = list.map((t) => new Date(t.occurred_at).getTime()).sort((a, b) => a - b);
    let gaps = [];
    for (let i = 1; i < dates.length; i++) gaps.push((dates[i] - dates[i - 1]) / 86400000);
    const avgGap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
    const looksMonthly = avgGap >= 20 && avgGap <= 40;
    if (consistent && looksMonthly) {
      const existing = await Subscription.findOne({ user_id: req.userId, merchant });
      const lastDate = new Date(dates[dates.length - 1]);
      const nextRenewal = new Date(lastDate.getTime() + avgGap * 86400000).toISOString().slice(0, 10);
      if (!existing) {
        await Subscription.create({ id: uuid(), user_id: req.userId, merchant, amount: Math.round(avg), cycle_days: Math.round(avgGap), next_renewal: nextRenewal });
        detectedCount++;
      } else {
        existing.amount = Math.round(avg);
        existing.cycle_days = Math.round(avgGap);
        existing.next_renewal = nextRenewal;
        await existing.save();
      }
    }
  }
  res.json({ detectedCount });
});

router.get('/', async (req, res) => {
  const subs = await Subscription.find({ user_id: req.userId, active: true }).sort({ next_renewal: 1 });
  res.json({ subscriptions: subs });
});

router.post('/', async (req, res) => {
  const { merchant, amount, cycleDays, nextRenewal } = req.body;
  if (!merchant || !amount) return res.status(400).json({ error: 'merchant and amount are required.' });
  const sub = await Subscription.create({ id: uuid(), user_id: req.userId, merchant, amount, cycle_days: cycleDays || 30, next_renewal: nextRenewal || null, detected: false });
  res.status(201).json({ subscription: sub });
});

router.delete('/:id', async (req, res) => {
  const result = await Subscription.updateOne({ id: req.params.id, user_id: req.userId }, { active: false });
  if (result.matchedCount === 0) return res.status(404).json({ error: 'Subscription not found.' });
  res.json({ ok: true });
});

export default router;
