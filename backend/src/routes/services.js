import express from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Service } from '../models/Service.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

function normalizeServicePayload(body = {}, isUpdate = false) {
  const payload = {};
  const name = body.name ?? body.nama;
  const price = body.price ?? body.harga;
  const category = body.category ?? body.kategori;
  const unit = body.unit ?? body.satuan;
  const etaHours = body.etaHours ?? body.estimasiJam;
  const description = body.description ?? body.deskripsi;
  const code = body.code ?? body.kode;

  if (name !== undefined) payload.name = String(name).trim();
  if (price !== undefined) payload.price = Number(price);
  if (category !== undefined) payload.category = String(category).trim().toLowerCase();
  if (unit !== undefined) payload.unit = String(unit).trim().toLowerCase();
  if (etaHours !== undefined) payload.etaHours = Number(etaHours);
  if (description !== undefined) payload.description = String(description).trim();
  if (body.imageKey !== undefined) payload.imageKey = String(body.imageKey).trim();
  if (body.isPopular !== undefined) payload.isPopular = Boolean(body.isPopular);
  if (body.isActive !== undefined) payload.isActive = Boolean(body.isActive);

  if (code !== undefined && String(code).trim()) {
    payload.code = String(code).trim().toUpperCase();
  } else if (!isUpdate) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    payload.code = `SVC-${suffix}`;
  }

  return payload;
}

export const servicesRouter = express.Router();

servicesRouter.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.all !== 'true') {
      filter.isActive = true;
    }
    if (req.query.category && req.query.category !== 'all') {
      filter.category = String(req.query.category).toLowerCase();
    }
    const searchTerm = req.query.q || req.query.search;
    if (searchTerm) {
      const escaped = String(searchTerm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { code: { $regex: escaped, $options: 'i' } },
      ];
    }

    const items = await Service.find(filter).sort({ isPopular: -1, createdAt: 1 });
    return res.json({
      sukses: true,
      jumlah: items.length,
      data: items,
      pesan: 'Daftar layanan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

servicesRouter.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'Format ID layanan tidak valid.' });
    }
    const item = await Service.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ sukses: false, pesan: 'Layanan tidak ditemukan.' });
    }
    return res.json({
      sukses: true,
      data: item,
      pesan: 'Detail layanan berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

servicesRouter.post('/', requireAuth, requireRole('admin', 'staf'), async (req, res, next) => {
  try {
    const payload = normalizeServicePayload(req.body, false);
    if (!payload.name || Number.isNaN(payload.price) || payload.price === undefined) {
      return res.status(400).json({
        sukses: false,
        pesan: 'Nama layanan dan harga wajib diisi.',
      });
    }

    const created = await Service.create(payload);

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'service.create',
      targetType: 'Service',
      targetId: String(created._id),
      summary: `Menambahkan layanan ${created.name} (Rp ${created.price.toLocaleString('id-ID')}/${created.unit})`,
    });

    return res.status(201).json({
      sukses: true,
      data: created,
      pesan: 'Layanan baru berhasil ditambahkan.',
    });
  } catch (err) {
    next(err);
  }
});

servicesRouter.put('/:id', requireAuth, requireRole('admin', 'staf'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'Format ID layanan tidak valid.' });
    }
    const payload = normalizeServicePayload(req.body, true);
    const updated = await Service.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ sukses: false, pesan: 'Layanan tidak ditemukan.' });
    }

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'service.update',
      targetType: 'Service',
      targetId: String(updated._id),
      summary: `Memperbarui layanan ${updated.name} (Rp ${updated.price.toLocaleString('id-ID')}/${updated.unit})`,
    });

    return res.json({
      sukses: true,
      data: updated,
      pesan: 'Layanan berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
});

servicesRouter.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'Format ID layanan tidak valid.' });
    }
    const deleted = await Service.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ sukses: false, pesan: 'Layanan tidak ditemukan.' });
    }

    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'service.delete',
      targetType: 'Service',
      targetId: String(deleted._id),
      summary: `Menghapus layanan ${deleted.name}`,
    });

    return res.json({
      sukses: true,
      data: { _id: deleted._id },
      pesan: 'Layanan berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});
