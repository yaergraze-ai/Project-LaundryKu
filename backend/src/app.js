import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { servicesRouter } from './routes/services.js';
import { vouchersRouter } from './routes/vouchers.js';
import { ordersRouter } from './routes/orders.js';
import { paymentsRouter, webhookRouter } from './routes/payments.js';
import { dashboardRouter } from './routes/dashboard.js';
import { usersRouter } from './routes/users.js';
import { notificationsRouter } from './routes/notifications.js';
import { reviewsRouter } from './routes/reviews.js';
import { chatRouter } from './routes/chat.js';
import { inventoryRouter } from './routes/inventory.js';
import { expensesRouter } from './routes/expenses.js';
import { complaintsRouter } from './routes/complaints.js';
import { pointsRouter } from './routes/points.js';
import { outletsRouter } from './routes/outlets.js';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://laundryku-web.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
];

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const envOrigins = String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowed = envOrigins.length > 0 ? envOrigins : DEFAULT_ALLOWED_ORIGINS;
  if (allowed.includes('*') || allowed.includes(origin)) return true;
  if (/^https:\/\/laundryku-web[a-z0-9-]*\.vercel\.app$/i.test(origin)) return true;
  return false;
}

export function createApp(routers = null) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (isAllowedOrigin(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      sukses: true,
      pesan: 'Layanan API LaundryKu aktif.',
      data: {
        service: 'LaundryKu API',
        version: '2.0.0',
        docs: '/api/health',
      },
    });
  });

  app.get('/api/health', (_req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = states[mongoose.connection.readyState] || 'unknown';
    res.json({
      sukses: true,
      data: {
        service: 'LaundryKu API',
        database: dbState,
        timestamp: new Date().toISOString(),
      },
      pesan: 'Server berjalan normal.',
    });
  });

  const resolved = routers || {
    auth: authRouter,
    services: servicesRouter,
    vouchers: vouchersRouter,
    orders: ordersRouter,
    payments: paymentsRouter,
    webhooks: webhookRouter,
    dashboard: dashboardRouter,
    users: usersRouter,
    notifications: notificationsRouter,
    reviews: reviewsRouter,
    chat: chatRouter,
    inventory: inventoryRouter,
    expenses: expensesRouter,
    complaints: complaintsRouter,
    points: pointsRouter,
    outlets: outletsRouter,
  };

  if (resolved.auth) app.use('/api/auth', resolved.auth);
  if (resolved.services) {
    app.use('/api/services', resolved.services);
    app.use('/api/items', resolved.services);
  }
  if (resolved.vouchers) app.use('/api/vouchers', resolved.vouchers);
  if (resolved.orders) app.use('/api/orders', resolved.orders);
  if (resolved.payments) {
    app.use('/api/payments', resolved.payments);
    // Convenience aliases matching /api/orders/:id/pay and /api/orders/:id/pay/sync
    app.use('/api/orders', resolved.payments);
  }
  if (resolved.webhooks) app.use('/api/webhooks', resolved.webhooks);
  if (resolved.dashboard) app.use('/api/dashboard', resolved.dashboard);
  if (resolved.users) app.use('/api/users', resolved.users);
  if (resolved.notifications) app.use('/api/notifications', resolved.notifications);
  if (resolved.reviews) app.use('/api/reviews', resolved.reviews);
  if (resolved.chat) app.use('/api/chat', resolved.chat);
  if (resolved.inventory) app.use('/api/inventory', resolved.inventory);
  if (resolved.expenses) app.use('/api/expenses', resolved.expenses);
  if (resolved.complaints) app.use('/api/complaints', resolved.complaints);
  if (resolved.points) app.use('/api/points', resolved.points);
  if (resolved.outlets) app.use('/api/outlets', resolved.outlets);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
