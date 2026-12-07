import express from 'express';
import mongoose from 'mongoose';
import { Outlet } from '../models/Outlet.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const outletsRouter = express.Router();

outletsRouter.get('/', async (_req, res, next) => {
  try {
    let outlets = await Outlet.find({ isActive: true }).sort({ isMain: -1, createdAt: 1 }).lean();
    if (outlets.length === 0) {
      outlets = [
        {
          _id: 'default-kesambi',
          code: 'KSB-01',
          name: 'LaundryKu Kesambi',
          address: 'Jl. Kesambi No. 18, Kesambi, Kota Cirebon',
          phone: '081122000001',
          openHours: '07.00 – 21.00 WIB',
          lat: -6.732023,
          lng: 108.552316,
          isMain: true,
          isActive: true,
        },
      ];
    }
    return res.json({
      sukses: true,
      jumlah: outlets.length,
      data: outlets,
      pesan: 'Daftar cabang outlet berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

outletsRouter.get('/all', requireAuth, requireRole('admin', 'staf'), async (_req, res, next) => {
  try {
    const outlets = await Outlet.find({}).sort({ isMain: -1, createdAt: 1 }).lean();
    return res.json({ sukses: true, jumlah: outlets.length, data: outlets, pesan: 'Daftar seluruh outlet dimuat.' });
  } catch (err) {
    next(err);
  }
});

outletsRouter.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { code, name, address, phone, openHours, lat, lng, isMain } = req.body || {};
    if (!code || !name || !address) {
      return res.status(400).json({ sukses: false, pesan: 'Kode, nama, dan alamat outlet wajib diisi.' });
    }
    const created = await Outlet.create({
      code: String(code).trim().toUpperCase(),
      name: String(name).trim(),
      address: String(address).trim(),
      phone: String(phone || '081122000001').trim(),
      openHours: String(openHours || '07.00 – 21.00 WIB').trim(),
      lat: lat !== undefined ? Number(lat) : -6.732023,
      lng: lng !== undefined ? Number(lng) : 108.552316,
      isMain: Boolean(isMain),
      isActive: true,
    });
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'outlet.create',
      targetType: 'Outlet',
      targetId: String(created._id),
      summary: `Menambahkan cabang ${created.name} (${created.code})`,
    });
    return res.status(201).json({ sukses: true, data: created, pesan: 'Cabang outlet baru berhasil ditambahkan.' });
  } catch (err) {
    next(err);
  }
});

outletsRouter.put('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID outlet tidak valid.' });
    }
    const { name, address, phone, openHours, lat, lng, isActive, isMain } = req.body || {};
    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (address !== undefined) update.address = String(address).trim();
    if (phone !== undefined) update.phone = String(phone).trim();
    if (openHours !== undefined) update.openHours = String(openHours).trim();
    if (lat !== undefined) update.lat = Number(lat);
    if (lng !== undefined) update.lng = Number(lng);
    if (isActive !== undefined) update.isActive = Boolean(isActive);
    if (isMain !== undefined) update.isMain = Boolean(isMain);

    const updated = await Outlet.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!updated) return res.status(404).json({ sukses: false, pesan: 'Outlet tidak ditemukan.' });
    return res.json({ sukses: true, data: updated, pesan: 'Data outlet berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

outletsRouter.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID outlet tidak valid.' });
    }
    const deleted = await Outlet.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ sukses: false, pesan: 'Outlet tidak ditemukan.' });
    return res.json({ sukses: true, data: { _id: deleted._id }, pesan: 'Outlet berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});
