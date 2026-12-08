import express from 'express';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Review } from '../models/Review.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getWibDayRange } from '../utils/security.js';

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const dashboardRouter = express.Router();

dashboardRouter.get('/stats', requireAuth, requireRole('admin', 'staf', 'kurir'), async (_req, res, next) => {
  try {
    const sevenDaysAgo = getWibDayRange(-6).start;

    const [orderAgg, dailyAgg, recentOrders, totalMembers, totalServices, reviewAgg] = await Promise.all([
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            omzetLunas: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$paymentStatus', 'lunas'] }, { $ne: ['$status', 'dibatalkan'] }] },
                  '$totalAmount',
                  0,
                ],
              },
            },
            completedOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'selesai'] }, 1, 0] },
            },
            activeOrders: {
              $sum: { $cond: [{ $in: ['$status', ['selesai', 'dibatalkan']] }, 0, 1] },
            },
            pendingPickup: {
              $sum: { $cond: [{ $in: ['$status', ['menunggu_jemput', 'dijemput_kurir']] }, 1, 0] },
            },
            inProcess: {
              $sum: { $cond: [{ $in: ['$status', ['antrean_cuci', 'sedang_dicuci', 'setrika_packing']] }, 1, 0] },
            },
            readyDelivery: {
              $sum: { $cond: [{ $in: ['$status', ['siap_antar', 'diantar_kurir']] }, 1, 0] },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: '+07:00',
              },
            },
            count: { $sum: 1 },
            omzet: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$paymentStatus', 'lunas'] }, { $ne: ['$status', 'dibatalkan'] }] },
                  '$totalAmount',
                  0,
                ],
              },
            },
          },
        },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(6).lean(),
      User.countDocuments({ role: 'member' }),
      Service.countDocuments({ isActive: true }),
      Review.aggregate([
        { $match: { isPublished: true } },
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            avgRating: { $avg: '$rating' },
          },
        },
      ]),
    ]);

    const summary = orderAgg[0] || {
      totalOrders: 0,
      omzetLunas: 0,
      completedOrders: 0,
      activeOrders: 0,
      pendingPickup: 0,
      inProcess: 0,
      readyDelivery: 0,
    };

    const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
    const dailyRevenue = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const range = getWibDayRange(offset);
      const hit = dailyMap.get(range.date);
      dailyRevenue.push({
        date: range.date,
        label: DAY_LABELS[range.dayOfWeek],
        omzet: hit?.omzet || 0,
        count: hit?.count || 0,
      });
    }

    const totalReviews = reviewAgg[0]?.totalReviews || 0;
    const averageRating = totalReviews > 0 ? Number((reviewAgg[0].avgRating || 5).toFixed(1)) : 5.0;

    return res.json({
      sukses: true,
      data: {
        totalOrders: summary.totalOrders,
        activeOrders: summary.activeOrders,
        completedOrders: summary.completedOrders,
        pendingPickup: summary.pendingPickup,
        inProcess: summary.inProcess,
        readyDelivery: summary.readyDelivery,
        omzetLunas: summary.omzetLunas,
        totalMembers,
        totalServices,
        averageRating,
        totalReviews,
        dailyRevenue,
        recentOrders,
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
      pesan: 'Riwayat aktivitas berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});
