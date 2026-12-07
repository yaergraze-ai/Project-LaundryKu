import express from 'express';
import mongoose from 'mongoose';
import { InventoryItem } from '../models/InventoryItem.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const inventoryRouter = express.Router();
inventoryRouter.use(requireAuth, requireRole('admin', 'staf'));

inventoryRouter.get('/', async (_req, res, next) => {
  try {
    const items = await InventoryItem.find({}).sort({ name: 1 }).lean();
    const lowStockCount = items.filter((i) => i.stock <= i.minStock).length;
    return res.json({
      sukses: true,
      jumlah: items.length,
      lowStockCount,
      data: items,
      pesan: 'Data stok bahan baku berhasil dimuat.',
    });
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post('/', async (req, res, next) => {
  try {
    const { name, category = 'deterjen', stock = 0, minStock = 5, unit = 'liter', costPerUnit = 0 } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ sukses: false, pesan: 'Nama bahan baku wajib diisi.' });
    }
    const created = await InventoryItem.create({
      name: String(name).trim(),
      category,
      stock: Number(stock),
      minStock: Number(minStock),
      unit: String(unit).trim(),
      costPerUnit: Number(costPerUnit),
      updatedBy: req.user.name,
    });
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'inventory.create',
      targetType: 'InventoryItem',
      targetId: String(created._id),
      summary: `Menambahkan stok ${created.name} (${created.stock} ${created.unit})`,
    });
    return res.status(201).json({ sukses: true, data: created, pesan: 'Item stok berhasil ditambahkan.' });
  } catch (err) {
    next(err);
  }
});

inventoryRouter.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID stok tidak valid.' });
    }
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ sukses: false, pesan: 'Item stok tidak ditemukan.' });

    const body = req.body || {};
    if (body.delta !== undefined) {
      item.stock = Math.max(0, Number((item.stock + Number(body.delta)).toFixed(2)));
    } else if (body.stock !== undefined) {
      item.stock = Math.max(0, Number(body.stock));
    }
    if (body.name !== undefined) item.name = String(body.name).trim();
    if (body.category !== undefined) item.category = body.category;
    if (body.minStock !== undefined) item.minStock = Math.max(0, Number(body.minStock));
    if (body.unit !== undefined) item.unit = String(body.unit).trim();
    if (body.costPerUnit !== undefined) item.costPerUnit = Math.max(0, Number(body.costPerUnit));
    item.updatedBy = req.user.name;

    await item.save();
    await ActivityLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'inventory.update',
      targetType: 'InventoryItem',
      targetId: String(item._id),
      summary: `Memperbarui stok ${item.name} -> ${item.stock} ${item.unit}`,
    });
    return res.json({ sukses: true, data: item, pesan: 'Stok berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

inventoryRouter.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ sukses: false, pesan: 'ID stok tidak valid.' });
    }
    const deleted = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ sukses: false, pesan: 'Item stok tidak ditemukan.' });
    return res.json({ sukses: true, data: { _id: deleted._id }, pesan: 'Item stok berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});
