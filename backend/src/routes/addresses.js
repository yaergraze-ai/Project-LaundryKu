import mongoose from 'mongoose';
import { normalizePhone } from '../utils/phone.js';
import { requireAuth } from '../middleware/auth.js';

export function registerAddressRoutes(router) {
  router.get('/addresses', requireAuth, (req, res) => {
    return res.json({
      sukses: true,
      jumlah: req.user.addresses.length,
      data: req.user.addresses,
      pesan: 'Daftar alamat berhasil dimuat.',
    });
  });

  router.post('/addresses', requireAuth, async (req, res, next) => {
    try {
      const { label, recipientName, phone, fullAddress, district, notes, isDefault } = req.body || {};
      if (!label || !recipientName || !fullAddress) {
        return res.status(400).json({
          sukses: false,
          pesan: 'Label, nama penerima, dan alamat lengkap wajib diisi.',
        });
      }

      const user = req.user;
      const shouldBeDefault = Boolean(isDefault) || user.addresses.length === 0;
      if (shouldBeDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }

      user.addresses.push({
        label: String(label).trim(),
        recipientName: String(recipientName).trim(),
        phone: normalizePhone(phone || user.phone || '081200000000'),
        fullAddress: String(fullAddress).trim(),
        district: String(district || 'Cirebon').trim(),
        notes: String(notes || '').trim(),
        lat: req.body?.lat !== undefined ? Number(req.body.lat) : -6.732023,
        lng: req.body?.lng !== undefined ? Number(req.body.lng) : 108.552316,
        isDefault: shouldBeDefault,
      });

      await user.save();
      return res.status(201).json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat baru berhasil disimpan.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/addresses/:addressId', requireAuth, async (req, res, next) => {
    try {
      const { addressId } = req.params;
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ sukses: false, pesan: 'ID alamat tidak valid.' });
      }
      const user = req.user;
      const target = user.addresses.id(addressId);
      if (!target) {
        return res.status(404).json({ sukses: false, pesan: 'Alamat tidak ditemukan.' });
      }

      const { label, recipientName, phone, fullAddress, district, notes, isDefault } = req.body || {};
      if (label !== undefined) target.label = String(label).trim();
      if (recipientName !== undefined) target.recipientName = String(recipientName).trim();
      if (phone !== undefined) target.phone = normalizePhone(phone);
      if (fullAddress !== undefined) target.fullAddress = String(fullAddress).trim();
      if (district !== undefined) target.district = String(district).trim();
      if (notes !== undefined) target.notes = String(notes).trim();
      if (isDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = String(a._id) === String(addressId);
        });
      }

      await user.save();
      return res.json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/addresses/:addressId', requireAuth, async (req, res, next) => {
    try {
      const { addressId } = req.params;
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ sukses: false, pesan: 'ID alamat tidak valid.' });
      }
      const user = req.user;
      const target = user.addresses.id(addressId);
      if (!target) {
        return res.status(404).json({ sukses: false, pesan: 'Alamat tidak ditemukan.' });
      }

      const wasDefault = target.isDefault;
      target.deleteOne();
      if (wasDefault && user.addresses.length > 0) {
        user.addresses[0].isDefault = true;
      }

      await user.save();
      return res.json({
        sukses: true,
        jumlah: user.addresses.length,
        data: user.addresses,
        pesan: 'Alamat berhasil dihapus.',
      });
    } catch (err) {
      next(err);
    }
  });
}
