# LaundryKu Multi-Platform (UTS + UAS PBP 2026 — Kelompok 2)

Platform manajemen jasa laundry modern berbasis **Multi-Platform (REST API + Web App + Android App)** dengan arsitektur satu sumber data (*single source of truth*) pada **MongoDB Atlas**.

> **Mata Kuliah:** Pemrograman Berbasis Platform (PBP) 2026  
> **Program Studi:** S1 Teknik Informatika — Fakultas Teknik, Universitas Muhammadiyah Cirebon (UMC)  
> **Kelompok:** Kelompok 2  
> **Live Web App:** https://laundryku-web.vercel.app  
> **Live REST API:** https://laundryku-api.vercel.app (Health: `https://laundryku-api.vercel.app/api/health`)  
> **Database Cloud:** MongoDB Atlas (`Cluster0`, AWS Singapore `ap-southeast-1`)

---

## Arsitektur Sistem

```
┌────────────────────────┐      ┌────────────────────────┐
│   Web App (React 18)   │      │ Android App (Kotlin)   │
│ Vite · Framer Motion   │      │ Jetpack Compose · M3   │
│ Chart.js · Apple HIG   │      │ Retrofit 2 · OkHttp    │
└───────────┬────────────┘      └───────────┬────────────┘
            │         HTTPS JSON REST       │
            └───────────────┬───────────────┘
                            ▼
            ┌───────────────────────────────┐
            │  Backend API (Node + Express) │
            │  JWT · OTP SMTP · Google GIS  │
            │  Midtrans Core API 14 Kanal   │
            └───────────────┬───────────────┘
                            ▼
            ┌───────────────────────────────┐
            │     MongoDB Atlas (Cloud)     │
            │  9 Collections (Mongoose 8)   │
            └───────────────────────────────┘
```

---

## Fitur Utama & Alur Terhubung (4 Peran)

1. **Publik & Autentikasi:**
   - Katalog layanan live, filter kategori, pencarian, pelacakan resi publik (sensor nomor HP & tanpa email), dan FAQ.
   - Registrasi Member (normalisasi `+62` -> `08`), Verifikasi Email OTP 6 digit anti-spam (tombol 1-tap `Tempel Kode`), Login Email/HP/Google Sign-In (GIS), serta Lupa & Reset Kata Sandi.
2. **Portal Member (Web Desktop Topbar + Mobile Liquid-Glass Dock & Android):**
   - Dashboard Loyalty Rewards (`Bronze / Silver / Gold`, +1 poin per Rp 1.000 lunas).
   - Wizard Pesanan 4 Langkah: pilih layanan, jemput/antar kurir (Rp 5.000/perjalanan, **GRATIS** mulai Rp 50.000), validasi voucher (`HEMAT20`, `MEMBERBARU`, `BEDCOVER15`), serta pemilih 14 kanal pembayaran Midtrans + COD dengan biaya admin transparan.
   - **Apple Wallet Payment Pass**: QRIS (DANA, GoPay, OVO, ShopeePay, M-Banking), GoPay, ShopeePay, 7 Bank Virtual Account (BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI), Alfamart, Indomaret, Akulaku, Kredivo, dan Tunai/COD — lengkap dengan salin nomor VA/kode, simulator Midtrans, cek status real-time, ganti metode, dan webhook SHA-512 idempoten.
   - Detail Pesanan, **Struk Digital siap cetak**, **Ulasan Bintang 1–5**, **Chat Outlet**, Buku Alamat CRUD, dan Pengaturan Profil.
3. **Panel Operasional (`Kurir`, `Staf`, `Admin`):**
   - **Kurir:** Klaim penjemputan, serah terima ke outlet, pengantaran, konfirmasi pembayaran tunai/COD (dengan guard pelunasan sebelum selesai).
   - **Staf & Admin:** Ringkasan KPI & Grafik Omzet 7 Hari (`Chart.js`), Antrean Pesanan + **Terima Walk-in (POS)** untuk tamu tanpa akun, pencatatan berat aktual timbang, konfirmasi tunai, CRUD Katalog Layanan (sinkron real-time ke Web & Android), Manajemen Voucher, Manajemen Pengguna, Inbox Chat Pelanggan, Moderasi Ulasan, dan Log Aktivitas.

---

## Struktur Direktori Monorepo

```
LaundryKu-Platform/
├── backend/       # Node.js + Express 4 + Mongoose 8 + Vitest (14/14 test pass)
├── web/           # React 18 + Vite 5 + Framer Motion + Chart.js (Vercel SPA)
├── android/       # Kotlin + Jetpack Compose + Material 3 + Retrofit 2 (APK)
├── design/        # Blueprint desain visual 9 halaman (FigCraft)
└── docs/          # Spesifikasi arsitektur & rencana implementasi
```

---

## Ringkasan Endpoint REST API

| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/health` | Publik | Status server & koneksi MongoDB |
| `POST` | `/api/auth/register`, `/verify-otp`, `/login`, `/google` | Publik | Registrasi OTP, Login JWT & Google Sign-In |
| `GET/POST/PUT/DELETE` | `/api/services` (alias `/api/items`) | Publik / Admin+Staf | CRUD Katalog Layanan (dukungan field EN & ID) |
| `GET/POST/PUT/DELETE` | `/api/vouchers`, `/api/vouchers/validate` | Publik / Admin | Validasi & CRUD Voucher Promo |
| `GET/POST/PUT/DELETE` | `/api/orders`, `/track/:code`, `/:id/status`, `/:id/pay/confirm` | RBAC 4 Peran | Alur Pesanan, Walk-in POS, Konfirmasi COD & Pelacakan |
| `GET/POST` | `/api/payments/channels`, `/orders/:id/pay`, `/orders/:id/sync` | Publik / Auth | Midtrans Core API 14 Kanal + Biaya Admin Transparan |
| `POST` | `/api/webhooks/midtrans` | Midtrans | Webhook verifikasi SHA-512 & poin loyalitas idempoten |
| `GET` | `/api/dashboard/stats`, `/api/dashboard/logs` | Admin / Staf / Kurir | KPI Omzet 7 Hari & Log Audit Aktivitas |
| `GET/POST/DELETE` | `/api/reviews`, `/api/reviews/:orderId` | Publik / Member / Admin | Ulasan Bintang 1–5 Pelanggan |
| `GET/POST` | `/api/chat/threads`, `/api/chat/messages` | Auth | Percakapan Member ↔ Staf Outlet |

---

## Cara Menjalankan Lokal

### 1. Backend API
```bash
cd backend
cp .env.example .env
npm install
npm test          # Jalankan 5 suite Vitest (14 test cases)
npm run dev       # Jalankan server Express
```

### 2. Web App (React + Vite)
```bash
cd web
cp .env.example .env
npm install
npm run dev       # http://localhost:5173
npm run build     # Build produksi
```

### 3. Android App (Kotlin + Jetpack Compose)
- Buka folder `android/` di Android Studio (JDK 17/21, Compile SDK 34).
- Atau bangun APK via terminal:
```bash
cd android
./gradlew assembleDebug assembleRelease
```

---

## Pengujian Otomatis

- **Backend Integration & Security Tests (`vitest`):** 5 suite, **14/14 test pass** (Auth + OTP + 403 `needsVerification`, Services/Items CRUD + Voucher, Orders RBAC + COD Guard + Walk-in `memberId: null`, Midtrans 14 Channels + Concurrent Webhook/Sync Idempotency, Dashboard + Reviews + Chat).
- **Web Production Build (`vite build`) & Browser Multi-Viewport QA:** `0px` horizontal overflow pada `1440px`, `768px`, `390px`, dan `320px`.
- **Android Build:** APK debug & release bertanda tangan (`pbp-kelompok2-final.apk`).
