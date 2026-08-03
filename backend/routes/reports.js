import { Router } from 'express';
import PDFDocument from 'pdfkit';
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

router.get('/:period/export.pdf', async (req, res) => {
  const { period } = req.params;
  const { from, to } = rangeFor(period);
  const txs = await Transaction.find({ user_id: req.userId, occurred_at: { $gte: from, $lte: to } }).sort({ occurred_at: 1 });
  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const byCategory = {};
  for (const t of txs.filter((t) => t.type === 'expense')) byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="finsight-${period}-report.pdf"`);
  doc.pipe(res);

  const fmt = (n) => `Rs ${Math.round(n).toLocaleString('en-IN')}`;
  const pageWidth = doc.page.width - 100;

  // Header
  doc.fontSize(22).font('Helvetica-Bold').fillColor('#0d1410').text('FinSight');
  doc.fontSize(10).font('Helvetica').fillColor('#666666')
    .text(`${period.charAt(0).toUpperCase() + period.slice(1)} Report  |  ${from} to ${to}`);
  doc.moveDown(1);
  doc.moveTo(50, doc.y).lineTo(50 + pageWidth, doc.y).strokeColor('#dddddd').stroke();
  doc.moveDown(1);

  // Summary
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#000000');
  const sy = doc.y;
  doc.text('Income', 50, sy);
  doc.text('Expense', 220, sy);
  doc.text('Net', 390, sy);
  doc.font('Helvetica').fontSize(14);
  doc.fillColor('#1a7f4e').text(fmt(income), 50, sy + 16);
  doc.fillColor('#b3261e').text(fmt(expense), 220, sy + 16);
  doc.fillColor('#0d1410').text(fmt(income - expense), 390, sy + 16);
  doc.moveDown(3);

  // Category breakdown
  doc.fontSize(13).font('Helvetica-Bold').fillColor('#0d1410').text('Category Breakdown');
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica');
  const sortedCats = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  if (sortedCats.length === 0) {
    doc.fillColor('#888888').text('No expenses in this period.');
  }
  for (const [cat, amt] of sortedCats) {
    const rowY = doc.y;
    doc.fillColor('#333333').text(cat, 50, rowY, { continued: false, width: 300 });
    doc.text(fmt(amt), 400, rowY, { width: 145, align: 'right' });
    doc.moveDown(0.3);
  }
  doc.moveDown(1.5);

  // Transactions table
  if (doc.y > doc.page.height - 150) doc.addPage();
  doc.fontSize(13).font('Helvetica-Bold').fillColor('#0d1410').text('Transactions');
  doc.moveDown(0.5);

  const cols = { date: 50, type: 115, category: 170, merchant: 280, amount: 460 };
  function drawRow(y, { date, type, category, merchant, amount }, isHeader = false) {
    doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(isHeader ? '#0d1410' : '#333333');
    doc.text(date, cols.date, y, { width: 60 });
    doc.text(type, cols.type, y, { width: 50 });
    doc.text(category, cols.category, y, { width: 105 });
    doc.text(merchant, cols.merchant, y, { width: 170 });
    doc.text(amount, cols.amount, y, { width: 95, align: 'right' });
  }

  let y = doc.y;
  drawRow(y, { date: 'Date', type: 'Type', category: 'Category', merchant: 'Merchant', amount: 'Amount' }, true);
  y += 16;
  doc.moveTo(50, y - 3).lineTo(50 + pageWidth, y - 3).strokeColor('#dddddd').stroke();

  for (const t of txs) {
    if (y > doc.page.height - 70) {
      doc.addPage();
      y = 50;
      drawRow(y, { date: 'Date', type: 'Type', category: 'Category', merchant: 'Merchant', amount: 'Amount' }, true);
      y += 16;
      doc.moveTo(50, y - 3).lineTo(50 + pageWidth, y - 3).strokeColor('#dddddd').stroke();
    }
    drawRow(y, {
      date: t.occurred_at.slice(0, 10),
      type: t.type,
      category: t.category,
      merchant: t.merchant || '-',
      amount: (t.type === 'income' ? '+' : '-') + fmt(t.amount),
    });
    y += 15;
  }

  doc.end();
});

export default router;