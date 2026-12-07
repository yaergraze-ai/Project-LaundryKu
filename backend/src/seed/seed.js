import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Voucher } from '../models/Voucher.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { Notification } from '../models/Notification.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { Expense } from '../models/Expense.js';
import { Outlet } from '../models/Outlet.js';

export async function seedDatabase() {
  const defaultPassHash = await bcrypt.hash('LaundryKu2026!', 10);
  const now = new Date();

  const defaultOutlets = [
    {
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
    {
      code: 'WBL-02',
      name: 'LaundryKu Watubelah',
      address: 'Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon',
      phone: '081122000009',
      openHours: '07.00 – 20.00 WIB',
      lat: -6.75891,
      lng: 108.49325,
      isMain: false,
      isActive: true,
    },
  ];
  for (const out of defaultOutlets) {
    await Outlet.updateOne({ code: out.code }, { $setOnInsert: out }, { upsert: true });
  }

  const demoUsers = [
    {
      name: 'Superadmin LaundryKu',
      email: 'superadmin@laundryku.id',
      phone: '081122000000',
      passwordHash: defaultPassHash,
      role: 'superadmin',
      emailVerifiedAt: now,
      points: 0,
    },
    {
      name: 'Admin LaundryKu',
      email: 'admin@laundryku.id',
      phone: '081122000001',
      passwordHash: defaultPassHash,
      role: 'admin',
      emailVerifiedAt: now,
      points: 0,
    },
    {
      name: 'Rina Staf Outlet',
      email: 'staf@laundryku.id',
      phone: '081122000002',
      passwordHash: defaultPassHash,
      role: 'staf',
      emailVerifiedAt: now,
      points: 0,
    },
    {
      name: 'Budi Kurir',
      email: 'kurir@laundryku.id',
      phone: '081122000003',
      passwordHash: defaultPassHash,
      role: 'kurir',
      emailVerifiedAt: now,
      points: 0,
    },
    {
      name: 'Aulia Rahma',
      email: 'member@laundryku.id',
      phone: '081288341092',
      passwordHash: defaultPassHash,
      role: 'member',
      emailVerifiedAt: now,
      points: 240,
      addresses: [
        {
          label: 'Rumah Utama',
          recipientName: 'Aulia Rahma',
          phone: '081288341092',
          fullAddress: 'Jl. Kesambi No. 18, Kec. Kesambi, Kota Cirebon',
          district: 'Kesambi',
          notes: 'Depan apotek, pagar putih',
          isDefault: true,
        },
        {
          label: 'Kos Kampus UMC',
          recipientName: 'Aulia Rahma',
          phone: '081288341092',
          fullAddress: 'Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon',
          district: 'Sumber',
          notes: 'Titip di resepsionis kos',
          isDefault: false,
        },
      ],
    },
  ];

  for (const u of demoUsers) {
    await User.updateOne({ email: u.email }, { $setOnInsert: u }, { upsert: true });
  }

  const demoServices = [
    {
      code: 'EXP-6H',
      name: 'Cuci Komplit Express 6 Jam',
      category: 'express',
      unit: 'kg',
      price: 12000,
      etaHours: 6,
      description: 'Cuci higienis, keringkan, setrika uap, dan lipat rapi siap pakai dalam 6 jam.',
      imageKey: 'service-express-shirt.jpg',
      isPopular: true,
      isActive: true,
    },
    {
      code: 'REG-24',
      name: 'Cuci Komplit Reguler',
      category: 'kiloan',
      unit: 'kg',
      price: 7000,
      etaHours: 24,
      description: 'Perawatan harian cuci, pengeringan penuh, dan setrika rapi dengan pewangi lembut.',
      imageKey: 'service-express-shirt.jpg',
      isPopular: true,
      isActive: true,
    },
    {
      code: 'LIP-24',
      name: 'Cuci Lipat Hemat',
      category: 'kiloan',
      unit: 'kg',
      price: 5500,
      etaHours: 24,
      description: 'Cuci bersih, pengeringan mesin suhu terkontrol, dan lipat presisi tanpa setrika.',
      imageKey: 'hero-linen-atelier.jpg',
      isPopular: false,
      isActive: true,
    },
    {
      code: 'STR-12',
      name: 'Setrika Uap Saja',
      category: 'kiloan',
      unit: 'kg',
      price: 5000,
      etaHours: 12,
      description: 'Setrika uap profesional bebas kilap untuk pakaian kerja dan seragam.',
      imageKey: 'service-express-shirt.jpg',
      isPopular: false,
      isActive: true,
    },
    {
      code: 'BED-KG',
      name: 'Bedcover & Selimut King Care',
      category: 'bedcover',
      unit: 'pcs',
      price: 35000,
      etaHours: 24,
      description: 'Pencucian tabung besar khusus serat tebal dengan bilasan antibakteri.',
      imageKey: 'service-bedcover-care.jpg',
      isPopular: true,
      isActive: true,
    },
    {
      code: 'SHO-DC',
      name: 'Deep Clean Sepatu & Tas',
      category: 'sepatu_tas',
      unit: 'pasang',
      price: 45000,
      etaHours: 48,
      description: 'Pembersihan detail upper, midsole, insole, serta anti-jamur ramah bahan suede/kanvas.',
      imageKey: 'service-shoe-care.jpg',
      isPopular: true,
      isActive: true,
    },
    {
      code: 'JAS-DR',
      name: 'Dry Clean Jas & Blazer',
      category: 'satuan',
      unit: 'pcs',
      price: 30000,
      etaHours: 48,
      description: 'Perawatan kering khusus jas formal, kebaya, dan blazer agar struktur kain tetap tegak.',
      imageKey: 'service-express-shirt.jpg',
      isPopular: false,
      isActive: true,
    },
    {
      code: 'KRP-PR',
      name: 'Cuci Karpet Premium',
      category: 'bedcover',
      unit: 'pcs',
      price: 55000,
      etaHours: 48,
      description: 'Ekstraksi debu mendalam dan pencucian karpet ruangan hingga bebas tungau.',
      imageKey: 'service-bedcover-care.jpg',
      isPopular: false,
      isActive: true,
    },
  ];

  for (const s of demoServices) {
    await Service.updateOne({ code: s.code }, { $setOnInsert: s }, { upsert: true });
  }

  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const demoVouchers = [
    {
      code: 'HEMAT20',
      title: 'Diskon 20% Layanan Express & Reguler',
      discountType: 'percent',
      discountValue: 20,
      minOrder: 30000,
      maxDiscount: 20000,
      quota: 200,
      usedCount: 14,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: 'BARUGABUNG',
      title: 'Potongan Rp10.000 Khusus Member Baru',
      discountType: 'fixed',
      discountValue: 10000,
      minOrder: 25000,
      maxDiscount: 10000,
      quota: 100,
      usedCount: 8,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: 'WEEKEND15',
      title: 'Diskon 15% Bedcover & Shoe Spa',
      discountType: 'percent',
      discountValue: 15,
      minOrder: 35000,
      maxDiscount: 25000,
      quota: 150,
      usedCount: 22,
      expiresAt: nextYear,
      isActive: true,
    },
  ];

  for (const v of demoVouchers) {
    await Voucher.updateOne({ code: v.code }, { $setOnInsert: v }, { upsert: true });
  }

  const member = await User.findOne({ email: 'member@laundryku.id' });
  const kurir = await User.findOne({ email: 'kurir@laundryku.id' });
  const expressSvc = await Service.findOne({ code: 'EXP-6H' });
  const bedcoverSvc = await Service.findOne({ code: 'BED-KG' });
  const shoeSvc = await Service.findOne({ code: 'SHO-DC' });

  const sampleOrders = [
    {
      ticketCode: 'LDR-261207-4821',
      memberId: member._id,
      customerName: member.name,
      customerEmail: member.email,
      customerPhone: member.phone,
      items: [
        {
          serviceId: expressSvc._id,
          serviceName: expressSvc.name,
          unit: expressSvc.unit,
          price: expressSvc.price,
          qty: 4,
          subtotal: 48000,
        },
      ],
      pickupType: 'pickup_courier',
      deliveryType: 'deliver_courier',
      pickupAddress: 'Jl. Kesambi No. 18, Kec. Kesambi, Kota Cirebon',
      deliveryAddress: 'Jl. Kesambi No. 18, Kec. Kesambi, Kota Cirebon',
      pickupSlot: 'Hari ini · 08:00 – 10:00 WIB',
      subtotal: 48000,
      deliveryFee: 10000,
      discountAmount: 0,
      totalAmount: 58000,
      paymentFee: 500,
      grandTotal: 58500,
      actualWeightKg: 4.1,
      status: 'sedang_dicuci',
      paymentStatus: 'lunas',
      pointsAwarded: true,
      payment: {
        method: 'qris',
        channel: 'qris',
        channelLabel: 'QRIS (DANA, GoPay, OVO, ShopeePay)',
        grossAmount: 58500,
        paidAt: new Date(Date.now() - 2 * 3600 * 1000),
      },
      statusHistory: [
        { status: 'menunggu_jemput', label: 'Pesanan Dibuat', actorName: member.name, actorRole: 'member', at: new Date(Date.now() - 3 * 3600 * 1000) },
        { status: 'dijemput_kurir', label: 'Dijemput Kurir', actorName: kurir.name, actorRole: 'kurir', at: new Date(Date.now() - 2.5 * 3600 * 1000) },
        { status: 'sedang_dicuci', label: 'Sedang Dicuci', actorName: 'Rina Staf Outlet', actorRole: 'staf', note: 'Berat aktual outlet 4,1 kg', at: new Date(Date.now() - 1.5 * 3600 * 1000) },
      ],
    },
    {
      ticketCode: 'LDR-261207-4825',
      memberId: member._id,
      customerName: member.name,
      customerEmail: member.email,
      customerPhone: member.phone,
      items: [
        {
          serviceId: bedcoverSvc._id,
          serviceName: bedcoverSvc.name,
          unit: bedcoverSvc.unit,
          price: bedcoverSvc.price,
          qty: 1,
          subtotal: 35000,
        },
      ],
      pickupType: 'dropoff',
      deliveryType: 'deliver_courier',
      pickupAddress: 'Drop-off Outlet Kesambi',
      deliveryAddress: 'Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon',
      subtotal: 35000,
      deliveryFee: 5000,
      discountAmount: 0,
      totalAmount: 40000,
      paymentFee: 0,
      grandTotal: 40000,
      status: 'diantar_kurir',
      courierId: kurir._id,
      courierName: kurir.name,
      paymentStatus: 'belum_bayar',
      payment: {
        method: 'cod',
        channel: 'cod',
        channelLabel: 'Bayar di Tempat (COD)',
        grossAmount: 40000,
      },
      statusHistory: [
        { status: 'antrean_cuci', label: 'Diterima di Outlet', actorName: 'Rina Staf Outlet', actorRole: 'staf', at: new Date(Date.now() - 18 * 3600 * 1000) },
        { status: 'diantar_kurir', label: 'Sedang Diantar Kurir', actorName: kurir.name, actorRole: 'kurir', at: new Date(Date.now() - 1 * 3600 * 1000) },
      ],
    },
    {
      ticketCode: 'LDR-261206-4790',
      memberId: member._id,
      customerName: member.name,
      customerEmail: member.email,
      customerPhone: member.phone,
      items: [
        {
          serviceId: shoeSvc._id,
          serviceName: shoeSvc.name,
          unit: shoeSvc.unit,
          price: shoeSvc.price,
          qty: 2,
          subtotal: 90000,
        },
      ],
      pickupType: 'pickup_courier',
      deliveryType: 'deliver_courier',
      pickupAddress: 'Jl. Kesambi No. 18, Kec. Kesambi, Kota Cirebon',
      deliveryAddress: 'Jl. Kesambi No. 18, Kec. Kesambi, Kota Cirebon',
      subtotal: 90000,
      deliveryFee: 0,
      discountAmount: 13500,
      voucherCode: 'WEEKEND15',
      totalAmount: 76500,
      paymentFee: 4000,
      grandTotal: 80500,
      status: 'selesai',
      paymentStatus: 'lunas',
      pointsAwarded: true,
      hasReview: true,
      payment: {
        method: 'bank_transfer',
        channel: 'va_bca',
        channelLabel: 'BCA Virtual Account',
        grossAmount: 80500,
        paidAt: new Date(Date.now() - 26 * 3600 * 1000),
      },
      statusHistory: [
        { status: 'menunggu_jemput', label: 'Pesanan Dibuat', actorName: member.name, actorRole: 'member', at: new Date(Date.now() - 30 * 3600 * 1000) },
        { status: 'selesai', label: 'Pesanan Selesai', actorName: kurir.name, actorRole: 'kurir', at: new Date(Date.now() - 20 * 3600 * 1000) },
      ],
    },
  ];

  for (const o of sampleOrders) {
    await Order.updateOne({ ticketCode: o.ticketCode }, { $setOnInsert: o }, { upsert: true });
  }

  const finishedOrder = await Order.findOne({ ticketCode: 'LDR-261206-4790' });
  const activeOrder = await Order.findOne({ ticketCode: 'LDR-261207-4821' });

  if (finishedOrder) {
    await Review.updateOne(
      { orderId: finishedOrder._id },
      {
        $setOnInsert: {
          orderId: finishedOrder._id,
          memberId: member._id,
          customerName: 'Aulia Rahma',
          serviceSummary: 'Deep Clean Sepatu & Tas (2 pasang)',
          rating: 5,
          comment: 'Sepatu kanvas putih kembali bersih seperti baru dan wangi segar. Kurir jemput tepat waktu!',
          isPublished: true,
        },
      },
      { upsert: true }
    );
  }

  if (activeOrder) {
    await Review.updateOne(
      { orderId: activeOrder._id },
      {
        $setOnInsert: {
          orderId: activeOrder._id,
          memberId: member._id,
          customerName: 'Dimas Pratama',
          serviceSummary: 'Cuci Komplit Express 6 Jam',
          rating: 5,
          comment: 'Order pagi, sore sudah rapi terlipat dan bisa langsung bayar pakai QRIS DANA. Sangat membantu!',
          isPublished: true,
        },
      },
      { upsert: true }
    );
  }

  const notifCount = await Notification.countDocuments({ userId: member._id });
  if (notifCount === 0 && activeOrder) {
    await Notification.create({
      userId: member._id,
      title: 'Cucian sedang diproses',
      message: `Pesanan ${activeOrder.ticketCode} sedang dicuci di outlet Kesambi.`,
      orderId: activeOrder._id,
    });
  }

  const logCount = await ActivityLog.countDocuments();
  if (logCount === 0) {
    await ActivityLog.create({
      actorName: 'Sistem LaundryKu',
      actorRole: 'system',
      action: 'seed',
      targetType: 'database',
      summary: 'Inisialisasi data awal layanan, voucher, dan akun operasional.',
    });
  }

  const invCount = await InventoryItem.countDocuments();
  if (invCount === 0) {
    await InventoryItem.insertMany([
      { name: 'Deterjen Cair Higienis Bio', category: 'deterjen', stock: 18, minStock: 5, unit: 'liter', costPerUnit: 22000 },
      { name: 'Pewangi Linen Sakura Premium', category: 'pewangi', stock: 9, minStock: 4, unit: 'liter', costPerUnit: 42000 },
      { name: 'Plastik Packing Roll 40cm', category: 'plastik', stock: 3, minStock: 5, unit: 'roll', costPerUnit: 28000 },
      { name: 'Penghilang Noda Oksigen', category: 'deterjen', stock: 6, minStock: 3, unit: 'botol', costPerUnit: 35000 },
    ]);
  }

  const expCount = await Expense.countDocuments();
  if (expCount === 0) {
    await Expense.insertMany([
      { title: 'Restok Deterjen & Pewangi Sakura', category: 'bahan_baku', amount: 45000, note: 'Pembelian rutin mingguan' },
      { title: 'Token Listrik & Air Outlet Kesambi', category: 'listrik_air', amount: 25000, note: 'Operasional mesin cuci & boiler uap' },
    ]);
  }

  return {
    users: await User.countDocuments(),
    services: await Service.countDocuments(),
    vouchers: await Voucher.countDocuments(),
    orders: await Order.countDocuments(),
    reviews: await Review.countDocuments(),
    inventory: await InventoryItem.countDocuments(),
    expenses: await Expense.countDocuments(),
  };
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase())
    .then((summary) => {
      console.log('Seed selesai:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed gagal:', err);
      process.exit(1);
    });
}
