import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';
import { forecastExpense, recommendBudgets } from '../utils/analytics.js';

const router = Router();
router.use(requireAuth);

// Calls Groq's free LLM API. Only real numbers from the user's own data are
// given to the model, so it can't invent figures. Returns null (never throws)
// if Groq isn't configured, errors, or takes longer than 8 seconds — the
// route falls back to the rule-based reply in that case.
async function askGroq(message, summary) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const systemPrompt = `You are FinSight, a friendly personal finance assistant. Answer the user's question using ONLY the JSON financial data given below — never invent numbers that aren't in it. Keep replies short (2-4 sentences), use ₹ for currency, and if the data doesn't cover the question, say so honestly instead of guessing.

Financial data:
${JSON.stringify(summary)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        temperature: 0.3,
        max_tokens: 300,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

router.post('/', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required.' });
  const userId = req.userId;
  const txs = (await Transaction.find({ user_id: userId })).map((t) => t.toJSON());
  const expenses = txs.filter((t) => t.type === 'expense');
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);

  // Try the real LLM first (if GROQ_API_KEY is set on the server).
  if (process.env.GROQ_API_KEY) {
    const byCategory = {};
    for (const t of expenses.filter((t) => t.occurred_at.startsWith(month))) {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    }
    const summary = {
      thisMonthIncome: txs.filter((t) => t.type === 'income' && t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0),
      thisMonthExpense: expenses.filter((t) => t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0),
      lastMonthExpense: expenses.filter((t) => t.occurred_at.startsWith(lastMonth)).reduce((s, t) => s + t.amount, 0),
      thisMonthByCategory: byCategory,
      recentTransactions: txs.slice(0, 15).map((t) => ({
        date: t.occurred_at.slice(0, 10), type: t.type, category: t.category, merchant: t.merchant, amount: t.amount,
      })),
      forecastNextMonth: forecastExpense(txs).nextMonth,
    };
    const llmReply = await askGroq(message, summary);
    if (llmReply) return res.json({ reply: llmReply, chart: null });
  }

  // Fallback: rule-based reply — works even with zero API keys configured.
  const { reply, chart } = ruleBasedReply(txs, expenses, message.toLowerCase(), month, lastMonth);
  res.json({ reply, chart });
});

function ruleBasedReply(txs, expenses, q, month, lastMonth) {
  let reply = null;
  let chart = null;
  const now = new Date();

  const monthNames = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
  const mentionedMonths = Object.keys(monthNames).filter((m) => q.includes(m));

  if (q.includes('compare') && mentionedMonths.length >= 2) {
    const year = now.getFullYear();
    const m1 = `${year}-${monthNames[mentionedMonths[0]]}`;
    const m2 = `${year}-${monthNames[mentionedMonths[1]]}`;
    const t1 = expenses.filter((t) => t.occurred_at.startsWith(m1)).reduce((s, t) => s + t.amount, 0);
    const t2 = expenses.filter((t) => t.occurred_at.startsWith(m2)).reduce((s, t) => s + t.amount, 0);
    reply = `${cap(mentionedMonths[0])}: ${t1} spent. ${cap(mentionedMonths[1])}: ${t2} spent. That's a ${t2 > t1 ? 'increase' : 'decrease'} of ${Math.abs(t2 - t1)} (${t1 ? Math.round((Math.abs(t2 - t1) / t1) * 100) : 0}%).`;
    chart = { type: 'bar', data: [{ label: cap(mentionedMonths[0]), value: t1 }, { label: cap(mentionedMonths[1]), value: t2 }] };
  } else if (q.includes('where') && q.includes('most')) {
    const byCat = {};
    for (const t of expenses) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    if (sorted.length) {
      reply = `You spent the most on ${sorted[0][0]} — a total of ${sorted[0][1]}.`;
      chart = { type: 'pie', data: sorted.slice(0, 6).map(([label, value]) => ({ label, value })) };
    } else {
      reply = "You don't have any expenses logged yet.";
    }
  } else if (q.includes('save') || q.includes('savings')) {
    const income = txs.filter((t) => t.type === 'income' && t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const exp = expenses.filter((t) => t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const saved = income - exp;
    reply = `This month you've earned ${income} and spent ${exp}, so you've saved ${saved}${income ? ` (${Math.round((saved / income) * 100)}% savings rate)` : ''}.`;
  } else if (q.includes('afford')) {
    const match = q.match(/[\d,]+/);
    const amount = match ? Number(match[0].replace(/,/g, '')) : null;
    const income = txs.filter((t) => t.type === 'income' && t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const exp = expenses.filter((t) => t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const disposable = income - exp;
    if (amount) {
      reply = disposable >= amount
        ? `Yes — you have ${disposable} left this month after expenses, which covers ${amount}.`
        : `It's tight — you have ${disposable} left this month, which is ${amount - disposable} short of ${amount}. Consider spreading it over ${Math.ceil(amount / Math.max(disposable, 1))} months.`;
    } else {
      reply = `You currently have ${disposable} left this month after expenses.`;
    }
  } else if (q.includes('shopping') || /show.*expenses/.test(q)) {
    const catMatch = ['food', 'shopping', 'travel', 'bills', 'transport', 'healthcare', 'entertainment'].find((c) => q.includes(c));
    const cat = catMatch || 'shopping';
    const catTxs = expenses.filter((t) => t.category.toLowerCase() === cat);
    const total = catTxs.reduce((s, t) => s + t.amount, 0);
    reply = `You have ${catTxs.length} ${cat} transactions totaling ${total}.`;
    chart = { type: 'list', data: catTxs.slice(0, 10).map((t) => ({ label: t.merchant || t.category, value: t.amount, date: t.occurred_at })) };
  } else if (q.includes('budget') && (q.includes('suggest') || q.includes('recommend'))) {
    const recs = recommendBudgets(txs);
    reply = recs.length
      ? `Based on your spending history, here are recommended monthly budgets: ${recs.slice(0, 5).map((r) => `${r.category} ₹${r.recommended}`).join(', ')}.`
      : 'Log a few more transactions and I can recommend budgets based on your habits.';
    chart = { type: 'bar', data: recs.slice(0, 6).map((r) => ({ label: r.category, value: r.recommended })) };
  } else if (q.includes('why') && q.includes('increas')) {
    const byCatThis = {}, byCatLast = {};
    for (const t of expenses) {
      if (t.occurred_at.startsWith(month)) byCatThis[t.category] = (byCatThis[t.category] || 0) + t.amount;
      if (t.occurred_at.startsWith(lastMonth)) byCatLast[t.category] = (byCatLast[t.category] || 0) + t.amount;
    }
    const diffs = Object.keys(byCatThis).map((c) => ({ category: c, diff: byCatThis[c] - (byCatLast[c] || 0) })).sort((a, b) => b.diff - a.diff);
    reply = diffs.length && diffs[0].diff > 0
      ? `Your expenses are up mainly because of ${diffs[0].category}, which increased by ${diffs[0].diff} compared to last month.`
      : 'Your overall expenses look stable or down compared to last month.';
  } else if (q.includes('forecast') || q.includes('predict') || q.includes('next month')) {
    const f = forecastExpense(txs);
    reply = `Based on your recent trend (${f.trend || 'stable'}), I predict you'll spend about ${f.nextMonth} next month (${f.confidence}% confidence).`;
    chart = { type: 'bar', data: [{ label: 'Next day', value: f.nextDay }, { label: 'Next week', value: f.nextWeek }, { label: 'Next month', value: f.nextMonth }] };
  } else {
    const totalExp = expenses.filter((t) => t.occurred_at.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    reply = `You've spent ${totalExp} so far this month across ${expenses.filter((t) => t.occurred_at.startsWith(month)).length} transactions. Try asking things like "where did I spend the most money?", "how much did I save?", or "predict next month".`;
  }

  return { reply, chart };
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

export default router;