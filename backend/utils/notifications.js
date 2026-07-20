import { v4 as uuid } from 'uuid';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import Bill from '../models/Bill.js';
import Goal from '../models/Goal.js';
import Notification from '../models/Notification.js';
import { detectAnomalies } from './analytics.js';

export async function generateNotifications(userId) {
  const messages = [];
  const thisMonth = new Date().toISOString().slice(0, 7);

  const budgets = await Budget.find({ user_id: userId, month: thisMonth });
  for (const b of budgets) {
    const txs = await Transaction.find({ user_id: userId, category: b.category, type: 'expense', occurred_at: new RegExp(`^${thisMonth}`) });
    const spent = txs.reduce((s, t) => s + t.amount, 0);
    if (spent > b.amount) {
      messages.push({ type: 'budget_alert', message: `You've exceeded your ${b.category} budget by ${Math.round(spent - b.amount)}.` });
    } else if (spent >= b.amount * 0.9) {
      messages.push({ type: 'budget_alert', message: `You're at ${Math.round((spent / b.amount) * 100)}% of your ${b.category} budget.` });
    }
  }

  const bills = await Bill.find({ user_id: userId, is_paid: false });
  const today = new Date();
  for (const bill of bills) {
    const due = new Date(bill.due_date);
    const daysUntil = Math.ceil((due - today) / 86400000);
    if (daysUntil >= 0 && daysUntil <= 3) {
      messages.push({ type: 'bill_reminder', message: `${bill.name} bill of ${bill.amount} is due in ${daysUntil} day(s).` });
    } else if (daysUntil < 0) {
      messages.push({ type: 'bill_reminder', message: `${bill.name} bill of ${bill.amount} is overdue.` });
    }
  }

  const goals = await Goal.find({ user_id: userId });
  for (const g of goals) {
    if (g.current_amount >= g.target_amount) {
      messages.push({ type: 'goal_milestone', message: `Goal achieved: ${g.name}!` });
    }
  }

  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const recentTxs = await Transaction.find({ user_id: userId, type: 'expense', occurred_at: { $gte: cutoff } });
  const anomalies = detectAnomalies(recentTxs.map(t => t.toJSON())).slice(0, 3);
  for (const a of anomalies) {
    messages.push({ type: 'large_transaction', message: a.message });
  }

  const oneDayAgo = new Date(Date.now() - 86400000);
  for (const m of messages) {
    const existing = await Notification.findOne({ user_id: userId, message: m.message, created_at: { $gte: oneDayAgo } });
    if (!existing) {
      await Notification.create({ id: uuid(), user_id: userId, type: m.type, message: m.message });
    }
  }
}
