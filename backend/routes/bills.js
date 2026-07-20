import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import Bill from '../models/Bill.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const bills = await Bill.find({ user_id: req.userId }).sort({ due_date: 1 });
  const today = new Date();
  const withStatus = bills.map((b) => {
    const obj = b.toJSON();
    const due = new Date(obj.due_date);
    const daysUntil = Math.ceil((due - today) / 86400000);
    return { ...obj, isPaid: !!obj.is_paid, daysUntil, isOverdue: !obj.is_paid && daysUntil < 0 };
  });
  res.json({ bills: withStatus });
});

router.post('/', async (req, res) => {
  const { name, amount, dueDate, recurring } = req.body;
  if (!name || !amount || !dueDate) return res.status(400).json({ error: 'name, amount, dueDate are required.' });
  const bill = await Bill.create({ id: uuid(), user_id: req.userId, name, amount, due_date: dueDate, recurring: recurring !== false });
  res.status(201).json({ bill });
});

router.put('/:id', async (req, res) => {
  const existing = await Bill.findOne({ id: req.params.id, user_id: req.userId });
  if (!existing) return res.status(404).json({ error: 'Bill not found.' });
  const { name, amount, dueDate, isPaid } = req.body;
  if (name !== undefined) existing.name = name;
  if (amount !== undefined) existing.amount = amount;
  if (dueDate !== undefined) existing.due_date = dueDate;
  if (isPaid !== undefined) existing.is_paid = !!isPaid;
  await existing.save();
  res.json({ bill: existing });
});

router.delete('/:id', async (req, res) => {
  const result = await Bill.deleteOne({ id: req.params.id, user_id: req.userId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Bill not found.' });
  res.json({ ok: true });
});

export default router;
