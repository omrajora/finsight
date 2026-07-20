import { v4 as uuid } from 'uuid';
import Transaction from '../models/Transaction.js';
import Goal from '../models/Goal.js';
import Budget from '../models/Budget.js';
import Badge from '../models/Badge.js';

const BADGE_DEFS = [
  { code: 'first_transaction', label: 'First Step Logged', check: (ctx) => ctx.txCount >= 1 },
  { code: 'logging_champion', label: 'Expense Logging Champion', check: (ctx) => ctx.txCount >= 50 },
  { code: 'saved_10000', label: 'Saved ₹10,000', check: (ctx) => ctx.totalSavings >= 10000 },
  { code: 'no_overspend_month', label: 'No Overspending', check: (ctx) => ctx.noOverspendMonth },
  { code: 'goal_achiever', label: 'Goal Achiever', check: (ctx) => ctx.completedGoals >= 1 },
];

export async function checkAndAwardBadges(userId) {
  const txCount = await Transaction.countDocuments({ user_id: userId });
  const incomeAgg = await Transaction.aggregate([
    { $match: { user_id: userId, type: 'income' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const expenseAgg = await Transaction.aggregate([
    { $match: { user_id: userId, type: 'expense' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const income = incomeAgg[0]?.total || 0;
  const expense = expenseAgg[0]?.total || 0;
  const totalSavings = Math.max(0, income - expense);
  const completedGoals = await Goal.countDocuments({ user_id: userId, $expr: { $gte: ['$current_amount', '$target_amount'] } });

  const thisMonth = new Date().toISOString().slice(0, 7);
  const budgets = await Budget.find({ user_id: userId, month: thisMonth });
  let noOverspendMonth = budgets.length > 0;
  for (const b of budgets) {
    const txs = await Transaction.find({ user_id: userId, category: b.category, type: 'expense', occurred_at: new RegExp(`^${thisMonth}`) });
    const spent = txs.reduce((s, t) => s + t.amount, 0);
    if (spent > b.amount) { noOverspendMonth = false; break; }
  }

  const ctx = { txCount, totalSavings, noOverspendMonth, completedGoals };
  const newBadges = [];
  for (const def of BADGE_DEFS) {
    if (def.check(ctx)) {
      const existing = await Badge.findOne({ user_id: userId, code: def.code });
      if (!existing) {
        await Badge.create({ id: uuid(), user_id: userId, code: def.code, label: def.label });
        newBadges.push(def.label);
      }
    }
  }
  return newBadges;
}
