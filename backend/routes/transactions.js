import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';
import { checkAndAwardBadges } from '../utils/gamification.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const { category, from, to, type, search, limit } = req.query;
  const filter = { user_id: req.userId };
  if (category) filter.category = category;
  if (type) filter.type = type;
  if (from || to) {
    filter.occurred_at = {};
    if (from) filter.occurred_at.$gte = from;
    if (to) filter.occurred_at.$lte = to;
  }
  if (search) {
    filter.$or = [
      { merchant: new RegExp(search, 'i') },
      { notes: new RegExp(search, 'i') },
    ];
  }
  let query = Transaction.find(filter).sort({ occurred_at: -1 });
  if (limit) query = query.limit(Number(limit));
  const rows = await query;
  res.json({ transactions: rows.map(r => r.toJSON()) });
});

router.get('/:id', async (req, res) => {
  const row = await Transaction.findOne({ id: req.params.id, user_id: req.userId });
  if (!row) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ transaction: row });
});

router.post('/', async (req, res) => {
  const b = req.body;
  if (!b.amount || !b.category || !b.occurredAt) {
    return res.status(400).json({ error: 'amount, category, and occurredAt are required.' });
  }
  const row = await Transaction.create({
    id: uuid(), user_id: req.userId, amount: b.amount, type: b.type || 'expense', category: b.category,
    subcategory: b.subcategory || null, merchant: b.merchant || null, location: b.location || null,
    payment_method: b.paymentMethod || null, currency: b.currency || 'INR', tags: b.tags || [],
    notes: b.notes || null, is_recurring: !!b.isRecurring, priority: b.priority || 'normal', occurred_at: b.occurredAt,
  });
  const newBadges = await checkAndAwardBadges(req.userId);
  res.status(201).json({ transaction: row, newBadges });
});

router.put('/:id', async (req, res) => {
  const existing = await Transaction.findOne({ id: req.params.id, user_id: req.userId });
  if (!existing) return res.status(404).json({ error: 'Transaction not found.' });
  const b = req.body;
  const fields = ['amount', 'type', 'category', 'subcategory', 'merchant', 'location', 'notes', 'priority'];
  for (const f of fields) if (b[f] !== undefined) existing[f] = b[f];
  if (b.paymentMethod !== undefined) existing.payment_method = b.paymentMethod;
  if (b.tags !== undefined) existing.tags = b.tags;
  if (b.isRecurring !== undefined) existing.is_recurring = !!b.isRecurring;
  if (b.occurredAt !== undefined) existing.occurred_at = b.occurredAt;
  await existing.save();
  res.json({ transaction: existing });
});

router.delete('/:id', async (req, res) => {
  const result = await Transaction.deleteOne({ id: req.params.id, user_id: req.userId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ ok: true });
});

export default router;
