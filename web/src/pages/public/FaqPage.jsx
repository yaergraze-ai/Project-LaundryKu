import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { PageTransition, SpringButton, SPRING_GENTLE } from '../../components/MotionPrimitives.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const FAQ_ITEMS = [
  {
    q: 'Berapa lama layanan Express?',
    a: 'Selesai dalam 6 jam sejak cucian diterima di outlet, lengkap cuci higienis 1 mesin 1 pelanggan, setrika uap, dan wangi rapi.',
  },
  {
    q: 'Apakah bisa bayar pakai DANA / QRIS?',
    a: 'Bisa! Mendukung QRIS (DANA, GoPay, OVO, ShopeePay, M-Banking) dengan biaya admin 0,7% (min Rp500), GoPay & ShopeePay Rp1.500, 7 Bank Virtual Account (BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI) Rp4.000, Alfamart/Indomaret Rp2.500, Akulaku/Kredivo Rp2.000, dan Tunai/COD Gratis.',
  },
  {
    q: 'Bagaimana cara melacak cucian?',
    a: 'Masukkan nomor resi di halaman Lacak Resi tanpa perlu login, atau pantau langsung di Portal Member Web & Aplikasi Android.',
  },
  {
    q: 'Bagaimana jika tidak punya akun?',
    a: 'Anda tetap bisa datang langsung (Walk-in) ke Outlet Kesambi — kasir kami akan mencatat pesanan tanpa perlu registrasi akun terlebih dahulu.',
  },
  {
    q: 'Berapa ongkir antar-jemput kurir?',
    a: 'Tarif flat Rp5.000 per perjalanan (jemput Rp5.000, antar Rp5.000), dan otomatis GRATIS 100% untuk subtotal layanan mulai Rp50.000.',
  },
];

export function FaqPage() {
  const { isAuthenticated } = useAuth();
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <PageTransition>
      <div className="container-narrow" style={{ paddingTop: 28, paddingBottom: 48, maxWidth: 680 }}>
        <h1 style={{ margin: '0 0 18px', fontSize: 'clamp(26px, 3.6vw, 36px)', fontWeight: 800 }}>Area & Bantuan</h1>

        {/* FigCraft Page 09 Forest Teal Coverage Area Card */}
        <div className="wallet-pass wallet-pass-qris" style={{ marginBottom: 24 }}>
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.84 }}>
            JANGKAUAN ANTAR-JEMPUT
          </span>
          <h2 style={{ margin: '6px 0 6px', fontSize: 23, fontWeight: 800, color: '#fff' }}>
            Cirebon & Sumber Sekitarnya
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: 13.5, opacity: 0.9, lineHeight: 1.55 }}>
            Kesambi · Kejaksan · Harjamukti · Kedawung · Watubelah (Kampus UMC) · Tuparev · Sumber
          </p>
          <span style={{ display: 'inline-block', padding: '5px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.18)', fontSize: 12, fontWeight: 700 }}>
            Gratis Ongkir ≥ Rp50rb
          </span>
        </div>

        <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 10 }}>
          PERTANYAAN UMUM (FAQ)
        </div>

        <div className="ios-grouped-list" style={{ marginBottom: 22 }}>
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} style={{ borderBottom: idx < FAQ_ITEMS.length - 1 ? '1px solid var(--border-hairline)' : 'none' }}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    padding: '17px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: 14.5,
                    color: 'var(--ink-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <span>{item.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 90 : 0 }} transition={SPRING_GENTLE} style={{ display: 'flex', flexShrink: 0 }}>
                    <ChevronRight size={17} color="var(--ink-muted)" />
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
                      <div style={{ padding: '0 20px 18px', fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <Link to={isAuthenticated ? '/member/pesan' : '/daftar'}>
          <SpringButton className="btn btn-primary btn-block btn-lg">Pesan Antar-Jemput Sekarang</SpringButton>
        </Link>
      </div>
    </PageTransition>
  );
}
