import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, required: true },
    unit: { type: String, default: 'kg' },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 0.5 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    label: { type: String, required: true },
    actorName: { type: String, default: 'Sistem LaundryKu' },
    actorRole: { type: String, default: 'system' },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: { type: String, default: null },
    channel: { type: String, default: null },
    channelLabel: { type: String, default: null },
    midtransOrderId: { type: String, default: null, index: true },
    transactionId: { type: String, default: null },
    qrUrl: { type: String, default: null },
    qrString: { type: String, default: null },
    vaNumber: { type: String, default: null },
    billerCode: { type: String, default: null },
    billKey: { type: String, default: null },
    paymentCode: { type: String, default: null },
    redirectUrl: { type: String, default: null },
    simulatorUrl: { type: String, default: null },
    grossAmount: { type: Number, default: 0 },
    paidAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, uppercase: true, index: true },
    outletId: { type: mongoose.Schema.Types.ObjectId, ref: 'Outlet', default: null },
    outletName: { type: String, default: 'LaundryKu Kesambi', trim: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    isWalkIn: { type: Boolean, default: false },
    customerName: { type: String, required: [true, 'Nama pelanggan wajib diisi'], trim: true },
    customerEmail: { type: String, default: '', trim: true, lowercase: true },
    customerPhone: { type: String, required: [true, 'Nomor HP pelanggan wajib diisi'], trim: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'Minimal 1 layanan harus dipilih'] },
    addons: {
      type: [
        new mongoose.Schema(
          {
            code: { type: String, required: true },
            name: { type: String, required: true },
            price: { type: Number, required: true, min: 0 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    addonsTotal: { type: Number, default: 0, min: 0 },
    pickupType: { type: String, enum: ['pickup_courier', 'dropoff'], default: 'pickup_courier' },
    deliveryType: { type: String, enum: ['deliver_courier', 'self_pickup'], default: 'deliver_courier' },
    pickupAddress: { type: String, default: '', trim: true },
    pickupLat: { type: Number, default: null },
    pickupLng: { type: Number, default: null },
    pickupSlot: { type: String, default: 'Hari ini · 10:00 – 12:00 WIB', trim: true },
    deliveryAddress: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    voucherCode: { type: String, default: null },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentFee: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    actualWeightKg: { type: Number, default: null, min: 0 },
    weightAdjustment: {
      originalTotal: { type: Number, default: null },
      revisedTotal: { type: Number, default: null },
      actualWeightKg: { type: Number, default: null },
      status: { type: String, enum: ['none', 'pending', 'approved', 'rejected'], default: 'none' },
      note: { type: String, default: '' },
      updatedAt: { type: Date, default: null },
    },
    courierCodSettled: { type: Boolean, default: false },
    courierCodSettledAt: { type: Date, default: null },
    status: {
      type: String,
      enum: [
        'menunggu_jemput',
        'dijemput_kurir',
        'antrean_cuci',
        'sedang_dicuci',
        'setrika_packing',
        'siap_antar',
        'diantar_kurir',
        'selesai',
        'dibatalkan',
      ],
      default: 'menunggu_jemput',
      index: true,
    },
    courierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    courierName: { type: String, default: null },
    paymentStatus: {
      type: String,
      enum: ['belum_bayar', 'menunggu_pembayaran', 'lunas', 'kadaluarsa', 'gagal'],
      default: 'belum_bayar',
      index: true,
    },
    pointsAwarded: { type: Boolean, default: false },
    hasReview: { type: Boolean, default: false },
    payment: { type: paymentSchema, default: () => ({}) },
    paymentHistoryIds: { type: [String], default: [], index: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
