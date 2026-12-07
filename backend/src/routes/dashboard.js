import express from 'express';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Review } from '../models/Review.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const dashboardRouter = express.Router();

dashboardRouter.get('/stats', requireAuth, requireRole('admin', 'staf', 'kurir'), async (_req, res, next) => {
  try {
    const [orders, totalMembers, totalServices, reviews] = await Promise.all([
      Order.find({}).sort({ createdAt: -1 }).lean(),
      User.countDocuments({ role: 'member' }),
      Service.countDocuments({ isActive: true }),
      Review.find({ isPublished: true }).lean(),
    ]);

    let omzetLunas = 0;
    let activeOrders = 0;
    let completedOrders = 0;
    let pendingPickup = 0;
    let inProcess = 0;
    let readyDelivery = 0;

    for (const o of orders) {
      if (o.paymentStatus === 'lunas') {
        omzetLunas += Number(o.totalAmount || 0);
      }
      if (o.status === 'selesai') completedOrders += 1;
      else if (o.status !== 'dibatalkan') activeOrders += 1;

      if (o.status === 'menunggu_jemput' || o.status === 'dijemput_kurir') pendingPickup += 1;
      if (['antrean_cuci', 'sedang_dicuci', 'setrika_packing'].includes(o.status)) inProcess += 1;
      if (o.status === 'siap_antar' || o.status === 'diantar_kurir') readyDelivery += 1;
    }

    // Build 7-day rolling revenue series
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dailyRevenue = [];

    for (let i = 6; i >= 0; i -= 1) {
      const start = new Date(today.getTime() - i * 86400000);
      const end = new Date(start.getTime() + 86400000);
      let omzet = 0;
      let count = 0;
      for (const o of orders) {
        const dt = new Date(o.createdAt);
        if (dt >= start && dt < end) {
          count += 1;
          if (o.paymentStatus === 'lunas') {
            omzet += Number(o.totalAmount || 0);
          }
        }
      }
      dailyRevenue.push({
        date: start.toISOString().slice(0, 10),
        label: DAY_LABELS[start.getDay()],
        omzet,
        count,
      });
    }

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1))
        : 5.0;

    return res.json({
      sukses: true,
      data: {
        totalOrders: orders.length,
        activeOrders,
        completedOrders,
        pendingPickup,
        inProcess,
        readyDelivery,
        omzetLunas,
        totalMembers,
        totalServices,
        averageRating,
        totalReviews,
        dailyRevenue,
        recentOrders: orders.slice(0, 6),
      },
      pesan: 'Statistik operasional berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

dashboardRouter.get('/logs', requireAuth, requireRole('admin', 'staf'), async (_req, res, next) => {
  try {
    const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(80).lean();
    return res.json({
      sukses: true,
      jumlah: logs.length,
      data: logs,
      pesan: 'Log aktivitas berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});
