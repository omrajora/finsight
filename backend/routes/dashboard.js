import { Router } from 'express';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import Bill from '../models/Bill.js';
import { requireAuth } from '../middleware/auth.js';
import { forecastExpense, financialHealthScore, generateInsights } from '../utils/analytics.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const userId = req.userId;
  const user = await User.findOne({ id: userId });
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const monthRegex = new RegExp(`^${month}`);

  const incomeTxs = await Transaction.find({ user_id: userId, type: 'income', occurred_at: monthRegex });
  const income = incomeTxs.reduce((s, t) => s + t.amount, 0);
  const expenseTxs = await Transaction.find({ user_id: userId, type: 'expense', occurred_at: monthRegex });
  const expense = expenseTxs.reduce((s, t) => s + t.amount, 0);

  const allIncomeTxs = await Transaction.find({ user_id: userId, type: 'income' });
  const allTimeIncome = allIncomeTxs.reduce((s, t) => s + t.amount, 0);
  const allExpenseTxs = await Transaction.find({ user_id: userId, type: 'expense' });
  const allTimeExpense = allExpenseTxs.reduce((s, t) => s + t.amount, 0);
  const netWorth = allTimeIncome - allTimeExpense;

  const effectiveIncome = income || user.monthly_income || 0;
  const savings = effectiveIncome - expense;
  const savingsRate = effectiveIncome > 0 ? Math.round((savings / effectiveIncome) * 100) : 0;

  const budgets = await Budget.find({ user_id: userId, month });
  let budgetAdherenceSum = 0;
  const budgetStatus = await Promise.all(budgets.map(async (b) => {
    const txs = await Transaction.find({ user_id: userId, category: b.category, type: 'expense', occurred_at: monthRegex });
    const spent = txs.reduce((s, t) => s + t.amount, 0);
    const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
    budgetAdherenceSum += pct <= 100 ? (100 - pct) / 5 : -10;
    return { category: b.category, budget: b.amount, spent, percentUsed: Math.round(pct) };
  }));
  const budgetAdherence = budgets.length ? budgetAdherenceSum / budgets.length : 10;

  const healthScore = financialHealthScore({ income: effectiveIncome, expense, savings, budgetAdherence });

  const todayStr = now.toISOString().slice(0, 10);
  const weekAheadStr = new Date(now.getTime() + 7 * 86400000).toISOString().slice(0, 10);
  const upcomingBills = (await Bill.find({
    user_id: userId, is_paid: false, due_date: { $gte: todayStr, $lte: weekAheadStr },
  }).sort({ due_date: 1 })).map(b => b.toJSON());

  const recentTransactions = (await Transaction.find({ user_id: userId }).sort({ occurred_at: -1 }).limit(8)).map(t => t.toJSON());

  const sixDaysAgo = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
  const weeklyRows = await Transaction.find({ user_id: userId, type: 'expense', occurred_at: { $gte: sixDaysAgo } });
  const weeklyMap = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    weeklyMap[d] = 0;
  }
  for (const r of weeklyRows) {
    const d = r.occurred_at.slice(0, 10);
    if (d in weeklyMap) weeklyMap[d] += r.amount;
  }
  const weeklySpending = Object.entries(weeklyMap).map(([date, amount]) => ({ date, amount }));

  const allTxs = (await Transaction.find({ user_id: userId })).map(t => t.toJSON());
  const forecast = forecastExpense(allTxs);
  const insights = generateInsights(allTxs, budgets.map(b => b.toJSON())).slice(0, 5);

  res.json({
    currentBalance: netWorth,
    monthlyIncome: effectiveIncome,
    monthlyExpense: expense,
    savings,
    savingsRate,
    financialHealthScore: healthScore,
    netWorth,
    upcomingBills,
    activeBudgets: budgetStatus,
    recentTransactions,
    weeklySpending,
    aiInsights: insights,
    expenseForecast: forecast,
  });
});

export default router;
