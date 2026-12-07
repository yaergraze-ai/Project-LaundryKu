import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(routers = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: (origin, cb) => cb(null, true),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      sukses: true,
      pesan: 'LaundryKu Multi-Platform REST API aktif.',
      data: {
        service: 'LaundryKu API',
        version: '1.0.0',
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

  if (routers.auth) app.use('/api/auth', routers.auth);
  if (routers.services) {
    app.use('/api/services', routers.services);
    app.use('/api/items', routers.services);
  }
  if (routers.vouchers) app.use('/api/vouchers', routers.vouchers);
  if (routers.orders) app.use('/api/orders', routers.orders);
  if (routers.payments) app.use('/api/payments', routers.payments);
  if (routers.webhooks) app.use('/api/webhooks', routers.webhooks);
  if (routers.dashboard) app.use('/api/dashboard', routers.dashboard);
  if (routers.users) app.use('/api/users', routers.users);
  if (routers.notifications) app.use('/api/notifications', routers.notifications);
  if (routers.reviews) app.use('/api/reviews', routers.reviews);
  if (routers.chat) app.use('/api/chat', routers.chat);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
