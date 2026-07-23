
import 'dotenv/config';
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
import express from 'express';
import cors from 'cors';
import { connectDB } from './db/index.js';

import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import analyticsRoutes from './routes/analytics.js';
import insightsRoutes from './routes/insights.js';
import dashboardRoutes from './routes/dashboard.js';
import goalRoutes from './routes/goals.js';
import subscriptionRoutes from './routes/subscriptions.js';
import billRoutes from './routes/bills.js';
import notificationRoutes from './routes/notifications.js';
import gamificationRoutes from './routes/gamification.js';
import reportRoutes from './routes/reports.js';
import chatRoutes from './routes/chat.js';

await connectDB();

const app = express();
const allowedOrigins = [
  'http://localhost:5173',
  process.env.APP_URL,
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'FinSight API' }));

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`FinSight backend running on http://localhost:${PORT}`));
