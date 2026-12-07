import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { PageTransition, SPRING_GENTLE } from '../../components/MotionPrimitives.jsx';

const FAQ_ITEMS = [
  {
    q: 'Berapa ongkos kirim jemput dan antar kurir LaundryKu?',
    a: 'Tarif jemput kurir Rp 5.000 dan antar kurir Rp 5.000 (total Rp 10.000 pulang-pergi). Untuk transaksi subtotal minimal Rp 50.000, ongkos jemput dan antar otomatis GRATIS 100%.',
  },
  {
    q: 'Apakah pakaian saya dicampur dengan pelanggan lain?',
    a: 'Tidak pernah. LaundryKu menerapkan standar 1 mesin cuci untuk 1 pelanggan (single-load wash) sehingga higienis, tidak tertukar, dan aman bagi pakaian berbahan halus.',
  },
  {
    q: 'Metode pembayaran apa saja yang tersedia dan berapa biaya adminnya?',
    a: 'Kami mendukung QRIS (DANA, GoPay, OVO, ShopeePay, M-Banking) dengan biaya layanan 0,7% (min Rp 500), GoPay & ShopeePay Rp 1.500, Virtual Account 7 Bank (BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI) Rp 4.000, Alfamart/Indomaret Rp 2.500, Akulaku/Kredivo Rp 2.000, serta Tunai / COD tanpa biaya admin (Gratis).',
  },
  {
    q: 'Bagaimana cara mendapatkan dan menukarkan poin loyalitas?',
    a: 'Setiap pembayaran lunas Rp 1.000 menghasilkan 1 Poin Loyalitas secara otomatis. Kumpulkan 100 poin untuk tier Silver dan 500 poin untuk tier Gold dengan prioritas penjemputan.',
  },
  {
    q: 'Bagaimana jika berat cucian berbeda saat ditimbang di outlet?',
    a: 'Staf outlet mencatat berat aktual (actualWeightKg) di sistem sebagai transparansi bukti timbang, sementara tagihan yang sudah dikunci saat checkout tidak berubah diam-diam tanpa persetujuan Anda.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <PageTransition>
      <div className="container-narrow" style={{ paddingTop: 40, paddingBottom: 48 }}>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <span className="badge badge-neutral" style={{ marginBottom: 10 }}>Pusat Bantuan</span>
          <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600 }}>
            Pertanyaan yang Sering Diajukan
          </h1>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="surface-card-sm" style={{ overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    padding: '18px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: 15,
                    color: 'var(--ink-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <span>{item.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={SPRING_GENTLE} style={{ display: 'flex' }}>
                    <ChevronDown size={18} color="var(--ink-muted)" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={SPRING_GENTLE}
                      style={{ overflow: 'hidden' }}
                    >
                      <div style={{ padding: '0 20px 18px', fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
