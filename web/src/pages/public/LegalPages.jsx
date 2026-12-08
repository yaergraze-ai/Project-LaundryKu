import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, ArrowLeft } from 'lucide-react';
import { PageTransition } from '../../components/MotionPrimitives.jsx';

export function PrivacyPolicyPage() {
  return (
    <PageTransition>
      <div className="container" style={{ maxWidth: 780, padding: '36px 20px 64px' }}>
        <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}>
          <ArrowLeft size={15} /> Kembali ke Beranda
        </Link>
        <div className="surface-card" style={{ padding: 'clamp(22px, 4vw, 38px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} color="var(--brand-primary)" />
            <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800 }}>Kebijakan Privasi LaundryKu</h1>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>Terakhir diperbarui: Desember 2026</p>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>1. Data yang Kami Kumpulkan</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Saat Anda mendaftar atau memesan di LaundryKu (Web maupun Aplikasi Android), kami mengumpulkan nama, alamat email,
              nomor WhatsApp/HP, alamat penjemputan/pengantaran beserta koordinat peta yang Anda pilih, riwayat pesanan laundry,
              dan status pembayaran digital. Jika Anda masuk menggunakan akun Google, kami hanya menerima nama, email terverifikasi,
              dan foto profil dasar dari Google.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>2. Penggunaan Data</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Data Anda digunakan secara eksklusif untuk memproses penjemputan dan pengantaran cucian, mengirim kode verifikasi
              keamanan (OTP & Verifikasi 2 Langkah), memproses tagihan pembayaran melalui Midtrans, memberikan poin loyalitas,
              serta menindaklanjuti layanan chat dan garansi cuci ulang. Kami tidak pernah menjual data pribadi pelanggan kepada pihak ketiga.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>3. Keamanan & Penyimpanan</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Kata sandi dienkripsi menggunakan hashing satu arah (bcrypt), seluruh lalu lintas data menggunakan HTTPS terenkripsi,
              sesi pada aplikasi Android dilindungi enkripsi AES-256-GCM Android Keystore, dan detail pembayaran diproses secara
              tersertifikasi oleh Midtrans Payment Gateway.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>4. Hak Pengguna & Penghapusan Akun</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Anda dapat memperbarui profil, mengganti email, mengeluarkan seluruh sesi perangkat, atau menonaktifkan akun secara
              mandiri melalui menu <strong>Profil → Pusat Keamanan & Preferensi</strong>, atau menghubungi outlet kami di
              Jl. Kesambi No. 18, Cirebon (0812-3456-7890).
            </p>
          </section>
        </div>
      </div>
    </PageTransition>
  );
}

export function TermsPage() {
  return (
    <PageTransition>
      <div className="container" style={{ maxWidth: 780, padding: '36px 20px 64px' }}>
        <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}>
          <ArrowLeft size={15} /> Kembali ke Beranda
        </Link>
        <div className="surface-card" style={{ padding: 'clamp(22px, 4vw, 38px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileText size={24} color="var(--brand-primary)" />
            <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800 }}>Syarat & Ketentuan Layanan</h1>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>Terakhir diperbarui: Desember 2026</p>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>1. Pemesanan & Penimbangan</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Estimasi berat pada saat pemesanan akan diverifikasi ulang oleh kurir/staf menggunakan timbangan digital outlet.
              Jika terdapat selisih berat pada pesanan belum lunas, penyesuaian total tagihan akan dikirimkan kepada pelanggan
              untuk disetujui melalui aplikasi sebelum pembayaran dilakukan.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>2. Pembayaran & Pembatalan</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              Pembayaran dapat dilakukan melalui kanal digital resmi (QRIS, Virtual Account, E-Wallet, Gerai Retail, PayLater)
              atau Bayar di Tempat (COD/Tunai). Pelanggan dapat membatalkan pesanan yang belum diproses dan belum lunas secara
              mandiri di halaman detail pesanan.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px' }}>3. Garansi Cuci Ulang</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              LaundryKu memberikan garansi cuci ulang atau setrika ulang gratis apabila hasil cucian tidak sesuai standar.
              Pengajuan klaim dapat dikirimkan melalui menu <strong>Komplain & Garansi</strong> maksimal 2x24 jam setelah
              pesanan diterima.
            </p>
          </section>
        </div>
      </div>
    </PageTransition>
  );
}
