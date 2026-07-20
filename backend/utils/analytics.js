// Lightweight statistical "AI" engine — pure JS, no external ML service needed.
// Implements: linear regression forecasting, z-score anomaly detection,
// rule-based insight generation, and budget recommendation heuristics.

export function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export function stddev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = mean(arr.map((x) => (x - m) ** 2));
  return Math.sqrt(variance);
}

// Simple linear regression y = a + bx, returns {slope, intercept, predict(x)}
export function linearRegression(points) {
  const n = points.length;
  if (n < 2) {
    const val = n === 1 ? points[0].y : 0;
    return { slope: 0, intercept: val, predict: () => val, r2: 0 };
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xMean = mean(xs);
  const yMean = mean(ys);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xMean) * (ys[i] - yMean);
    den += (xs[i] - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;
  // R^2
  const predicted = xs.map((x) => intercept + slope * x);
  const ssRes = ys.reduce((s, y, i) => s + (y - predicted[i]) ** 2, 0);
  const ssTot = ys.reduce((s, y) => s + (y - yMean) ** 2, 0);
  const r2 = ssTot === 0 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  return { slope, intercept, predict: (x) => intercept + slope * x, r2 };
}

// Group daily totals for last N days into {date: total}
export function dailyTotals(transactions) {
  const map = {};
  for (const t of transactions) {
    const d = t.occurred_at.slice(0, 10);
    map[d] = (map[d] || 0) + t.amount;
  }
  return map;
}

// Forecast next day/week/month expense using linear regression over daily totals
export function forecastExpense(transactions) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totals = dailyTotals(expenses);
  const dates = Object.keys(totals).sort();
  if (dates.length < 3) {
    const avgDaily = mean(Object.values(totals));
    return {
      nextDay: Math.round(avgDaily),
      nextWeek: Math.round(avgDaily * 7),
      nextMonth: Math.round(avgDaily * 30),
      confidence: dates.length ? 40 : 0,
      method: 'average',
    };
  }
  const start = new Date(dates[0]).getTime();
  const points = dates.map((d) => ({
    x: Math.round((new Date(d).getTime() - start) / 86400000),
    y: totals[d],
  }));
  const reg = linearRegression(points);
  const lastX = points[points.length - 1].x;
  const nextDayVal = Math.max(0, reg.predict(lastX + 1));
  // week/month via average of trend-adjusted daily values, floored at 0
  let weekSum = 0, monthSum = 0;
  for (let i = 1; i <= 7; i++) weekSum += Math.max(0, reg.predict(lastX + i));
  for (let i = 1; i <= 30; i++) monthSum += Math.max(0, reg.predict(lastX + i));
  const confidence = Math.min(95, Math.round(40 + reg.r2 * 55 + Math.min(dates.length, 30)));
  return {
    nextDay: Math.round(nextDayVal),
    nextWeek: Math.round(weekSum),
    nextMonth: Math.round(monthSum),
    confidence: Math.max(35, Math.min(95, confidence)),
    method: 'linear_regression',
    trend: reg.slope > 0.5 ? 'increasing' : reg.slope < -0.5 ? 'decreasing' : 'stable',
  };
}

// Anomaly detection via z-score per category
export function detectAnomalies(transactions) {
  const byCategory = {};
  for (const t of transactions.filter((t) => t.type === 'expense')) {
    byCategory[t.category] = byCategory[t.category] || [];
    byCategory[t.category].push(t);
  }
  const anomalies = [];
  for (const [category, txs] of Object.entries(byCategory)) {
    if (txs.length < 4) continue;
    const amounts = txs.map((t) => t.amount);
    const m = mean(amounts);
    const sd = stddev(amounts);
    if (sd === 0) continue;
    for (const t of txs) {
      const z = (t.amount - m) / sd;
      if (z >= 2) {
        anomalies.push({
          transactionId: t.id,
          category,
          amount: t.amount,
          averageAmount: Math.round(m),
          zScore: Math.round(z * 100) / 100,
          date: t.occurred_at,
          merchant: t.merchant,
          message: `${category} expense of ${t.amount} is unusually high (avg is ${Math.round(m)})`,
        });
      }
    }
  }
  return anomalies.sort((a, b) => b.zScore - a.zScore);
}

// Recommend budgets based on trailing average of last N months per category
export function recommendBudgets(transactions) {
  const byCategory = {};
  for (const t of transactions.filter((t) => t.type === 'expense')) {
    byCategory[t.category] = byCategory[t.category] || [];
    byCategory[t.category].push(t);
  }
  const monthsSeen = new Set(transactions.map((t) => t.occurred_at.slice(0, 7)));
  const numMonths = Math.max(1, monthsSeen.size);
  const recs = [];
  for (const [category, txs] of Object.entries(byCategory)) {
    const total = txs.reduce((s, t) => s + t.amount, 0);
    const avgPerMonth = total / numMonths;
    // add small buffer (10%) to avoid overly tight budgets
    recs.push({ category, recommended: Math.round(avgPerMonth * 1.1) });
  }
  return recs.sort((a, b) => b.recommended - a.recommended);
}

// Rule-based natural-language insight generator
export function generateInsights(transactions, budgets) {
  const insights = [];
  const expenses = transactions.filter((t) => t.type === 'expense');
  const now = new Date();
  const thisMonth = now.toISOString().slice(0, 7);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonth = lastMonthDate.toISOString().slice(0, 7);

  const byMonthCategory = {};
  for (const t of expenses) {
    const m = t.occurred_at.slice(0, 7);
    byMonthCategory[m] = byMonthCategory[m] || {};
    byMonthCategory[m][t.category] = (byMonthCategory[m][t.category] || 0) + t.amount;
  }

  const thisMonthCats = byMonthCategory[thisMonth] || {};
  const lastMonthCats = byMonthCategory[lastMonth] || {};

  for (const [cat, amt] of Object.entries(thisMonthCats)) {
    const prev = lastMonthCats[cat];
    if (prev && prev > 0) {
      const growth = ((amt - prev) / prev) * 100;
      if (Math.abs(growth) >= 15) {
        insights.push({
          type: growth > 0 ? 'warning' : 'positive',
          message: `${cat} spending ${growth > 0 ? 'increased' : 'decreased'} by ${Math.abs(Math.round(growth))}% compared to last month.`,
        });
      }
    }
  }

  // Weekend vs weekday
  let weekend = 0, weekday = 0, weekendCount = 0, weekdayCount = 0;
  for (const t of expenses) {
    const day = new Date(t.occurred_at).getDay();
    if (day === 0 || day === 6) { weekend += t.amount; weekendCount++; }
    else { weekday += t.amount; weekdayCount++; }
  }
  if (weekendCount > 0 && weekdayCount > 0) {
    const weekendAvg = weekend / weekendCount;
    const weekdayAvg = weekday / weekdayCount;
    if (weekdayAvg > 0) {
      const diff = ((weekendAvg - weekdayAvg) / weekdayAvg) * 100;
      if (diff >= 20) {
        insights.push({ type: 'info', message: `You spend ${Math.round(diff)}% more on weekends than weekdays on average.` });
      }
    }
  }

  // Budget status
  for (const b of budgets) {
    const spent = expenses
      .filter((t) => t.category === b.category && t.occurred_at.slice(0, 7) === b.month)
      .reduce((s, t) => s + t.amount, 0);
    if (spent > b.amount) {
      insights.push({ type: 'warning', message: `${b.category} exceeded budget by ${Math.round(spent - b.amount)}.` });
    } else if (spent > b.amount * 0.85) {
      insights.push({ type: 'info', message: `${b.category} is at ${Math.round((spent / b.amount) * 100)}% of budget.` });
    }
  }

  // Biggest category
  const totalsByCat = {};
  for (const t of expenses) totalsByCat[t.category] = (totalsByCat[t.category] || 0) + t.amount;
  const sorted = Object.entries(totalsByCat).sort((a, b) => b[1] - a[1]);
  if (sorted.length) {
    insights.push({ type: 'info', message: `Your biggest expense category overall is ${sorted[0][0]} (${Math.round(sorted[0][1])} total).` });
  }

  return insights;
}

export function financialHealthScore({ income, expense, savings, budgetAdherence }) {
  let score = 50;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  score += Math.max(-20, Math.min(30, savingsRate - 10));
  score += Math.max(-20, Math.min(20, budgetAdherence));
  if (income > 0 && expense > income) score -= 20;
  return Math.max(0, Math.min(100, Math.round(score)));
}
