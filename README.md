# LaundryKu Multi-Platform (UTS + UAS PBP 2026 — Kelompok 2)

Platform manajemen jasa laundry modern berbasis **Multi-Platform (REST API + Web App + Android App)** dengan **100% Paritas Visual & Fitur Web ↔ Android** dan arsitektur satu sumber data (*single source of truth*) pada **MongoDB Atlas**.

> **Mata Kuliah:** Pemrograman Berbasis Platform (PBP) 2026  
> **Program Studi:** S1 Teknik Informatika — Fakultas Teknik, Universitas Muhammadiyah Cirebon (UMC)  
> **Kelompok:** Kelompok 2  
> **Live Web App:** https://laundryku-web.vercel.app  
> **Live REST API:** https://laundryku-api.vercel.app (Health: `https://laundryku-api.vercel.app/api/health`)  
> **Database Cloud:** MongoDB Atlas (`Cluster0`, AWS Singapore `ap-southeast-1`)

---

## Arsitektur Sistem

```
┌──────────────────────────┐      ┌──────────────────────────┐
│    Web App (React 18)    │      │   Android App (Kotlin)   │
│ Vite · Framer Motion     │      │ Jetpack Compose · M3     │
│ Leaflet OSM · Chart.js   │      │ HorizontalPager · Coil   │
│ 17 Logo PNG Resmi · HIG  │      │ 17 Logo PNG Resmi · HIG  │
└────────────┬─────────────┘      └────────────┬─────────────┘
             │         HTTPS JSON REST         │
             └────────────────┬────────────────┘
                              ▼
             ┌─────────────────────────────────┐
             │   Backend API (Node + Express)  │
             │   JWT · OTP SMTP · Google GIS   │
             │   Midtrans Core API 14 Kanal    │
             │   Rate Limit · SHA-512 Webhook  │
             └────────────────┬────────────────┘
                              ▼
             ┌─────────────────────────────────┐
             │      MongoDB Atlas (Cloud)      │
             │  12 Collections (Mongoose 8)    │
             └─────────────────────────────────┘
```

---

## Fitur Utama & Paritas 100% Web ↔ Android (4 Peran)

1. **Publik & Autentikasi:**
   - Katalog layanan live dengan **Swipeable Carousel**, foto editorial HD, filter kategori, pencarian, pelacakan resi publik (sensor nomor HP & tanpa email), ulasan pelanggan (+ balasan resmi outlet), dan FAQ.
   - Registrasi Member (normalisasi `+62` -> `08`), Verifikasi Email OTP 6 digit (tombol 1-tap `Tempel Kode`), Login Email/HP/Google Sign-In (GIS), serta Lupa & Reset Kata Sandi (dengan rate-limit & lockout 5 percobaan).
2. **Portal Member (Web Responsif Container-Query & Android Jetpack Compose):**
   - **LIVE Activity Hero Pass** bergradasi Forest Teal dengan progress bar 4 tahap (`Jemput → Cuci → Setrika → Antar`) & Rewards Loyalty (`Bronze / Silver / Gold`, +1 poin per Rp 1.000 lunas).
   - **Layanan Populer Swipeable Carousel** (`SwipeCarousel` di Web & `HorizontalPager` dengan efek depth scale/alpha di Android).
   - **Wizard Pesanan 4 Langkah**: pilih layanan, **Peta Interaktif Leaflet OpenStreetMap / Pilihan Area Cirebon + Jarak Haversine GPS**, ongkir Rp 5.000/leg (**GRATIS** mulai Rp 50.000), validasi voucher (`HEMAT20`, `MEMBERBARU`, `BEDCOVER15`), serta **14 kanal pembayaran Midtrans + COD** dengan **17 Logo PNG Resmi Asli** (`QRIS, DANA, GoPay, OVO, ShopeePay, BCA, Mandiri, BNI, BRI, Permata, CIMB Niaga, BSI, Alfamart, Indomaret, Akulaku, Kredivo, COD`).
   - **Apple Wallet Metallic Payment Pass** (Emerald / Sapphire / Obsidian / Retail), QRIS image, salin nomor VA / Mandiri Bill Key / kode gerai, simulator Midtrans, cek status real-time, ganti metode, dan webhook SHA-512 idempoten.
   - **Detail Pesanan & Struk Digital + QR Tiket Scannable**, **Komplain & Garansi Cuci Ulang**, **Ulasan Bintang 1–5**, **Chat Outlet**, **Notifikasi Bell**, **Buku Alamat CRUD + GPS**, dan **Profil Obsidian Membership Card**.
3. **Panel Operasional (`Kurir`, `Staf`, `Admin`) — Tersedia Identik di Web & Android:**
   - **Kurir:** Klaim penjemputan atomik, serah terima ke outlet, pengantaran dengan titik GPS, konfirmasi COD (dengan guard pelunasan sebelum selesai).
   - **Staf & Admin:**
     - **Ringkasan KPI & Grafik Omzet 7 Hari** (`Chart.js` di Web & Capsule Bar Chart di Android).
     - **Antrean Pesanan & Papan Kanban 6 Tahap** + **Terima Walk-in (POS Kasir)** + input berat timbang aktual (`actualWeightKg`).
     - **Stok Bahan Baku (Inventory CRUD)** dengan peringatan stok menipis & tombol restock cepat `-1 / +1 / +5`.
     - **Keuangan, Pengeluaran & Laba Bersih** (`Omzet Lunas − Pengeluaran`), rekap Digital Midtrans vs Tunai COD, **Unduh Laporan CSV** & **Cetak PDF**.
     - **Komplain & Garansi Pelanggan** (tindak lanjut & notifikasi otomatis ke Member).
     - **CRUD Katalog Layanan**, **Voucher Promo**, **Chat Pelanggan Inbox**, **Akun & Peran**, **Ulasan & Balasan Resmi Outlet**, dan **Log Aktivitas Audit Trail**.

---

## Struktur Direktori Monorepo

```
LaundryKu-Platform/
├── backend/                  # Node.js + Express 4 + Mongoose 8 (12 Models) + Vitest (20/20 pass)
├── web/                      # React 18 + Vite 5 + Framer Motion + Leaflet + QR + 17 PNG Logos
├── android/                  # Kotlin + Jetpack Compose + M3 + Retrofit 2 + 17 PNG Logos + HD Photos
├── pbp-kelompok2-final.apk   # Signed Release APK (terhubung langsung ke cloud API & Atlas)
├── design/                   # Blueprint desain visual 9 halaman (FigCraft)
└── docs/                     # Spesifikasi arsitektur & rencana implementasi
```

---

## Ringkasan Endpoint REST API (12 Koleksi MongoDB Atlas)

| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/health` | Publik | Status server & koneksi MongoDB |
| `POST/PUT/DELETE` | `/api/auth/*` (`register`, `verify-otp`, `login`, `google`, `forgot-password`, `reset-password`, `profile`, `addresses`) | Publik / Auth | Autentikasi JWT, OTP, Google GIS, Profil & Buku Alamat GPS |
| `GET/POST/PUT/DELETE` | `/api/services` (alias `/api/items`) | Publik / Admin+Staf | CRUD Katalog Layanan (dukungan field EN & ID) |
| `GET/POST/PUT/DELETE` | `/api/vouchers`, `/api/vouchers/validate` | Publik / Admin | Validasi & CRUD Voucher Promo |
| `GET/POST/PUT/DELETE` | `/api/orders`, `/track/:code`, `/:id/status`, `/:id/pay/confirm` | RBAC 4 Peran | Alur Pesanan, Kanban, Walk-in POS, Konfirmasi COD & Pelacakan |
| `GET/POST` | `/api/payments/channels`, `/orders/:id/pay`, `/orders/:id/sync` | Publik / Auth | Midtrans Core API 14 Kanal + Biaya Admin Transparan |
| `POST` | `/api/webhooks/midtrans` | Midtrans | Webhook verifikasi SHA-512 & poin loyalitas idempoten |
| `GET/POST/PUT/DELETE` | `/api/inventory` | Admin / Staf | Manajemen Stok Bahan Baku & Restock Delta |
| `GET/POST/DELETE` | `/api/expenses`, `/api/expenses/report.csv` | Admin / Staf | Buku Pengeluaran, Rekap Laba Bersih & Ekspor CSV |
| `GET/POST/PUT` | `/api/complaints`, `/api/complaints/:id/resolve` | Member / Staf / Admin | Tiket Komplain & Garansi Cuci Ulang |
| `GET/POST/PUT/DELETE` | `/api/reviews`, `/:orderId`, `/:id/reply` | Publik / Member / Staf+Admin | Ulasan Bintang 1–5 & Balasan Resmi Outlet |
| `GET/POST` | `/api/chat/threads`, `/api/chat/messages` | Member / Staf / Admin | Percakapan Member ↔ Staf Outlet (anti-IDOR) |
| `GET/PUT` | `/api/notifications`, `/api/users`, `/api/dashboard/stats`, `/logs` | RBAC | Notifikasi, Manajemen Pengguna, KPI 7 Hari & Audit Log |

---

## Cara Menjalankan Lokal

### 1. Backend API
```bash
cd backend
cp .env.example .env
npm install
npm test          # Jalankan 7 suite Vitest (20/20 test cases pass)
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
- Atau bangun Release APK via terminal:
```bash
cd android
./gradlew assembleRelease
```

---

## Pengujian & Verifikasi

- **Backend Integration & Security Tests (`vitest`):** 7 suite, **20/20 test pass** (Auth + OTP + Lockout, Services/Items CRUD + Voucher, Orders RBAC + COD Guard + Walk-in `memberId: null`, Midtrans 14 Channels + SHA-512 Webhook Idempotency, Security Hardening, serta Enterprise Modules: Inventory, Expenses/CSV, Complaints & Review Replies).
- **Live Cloud API & Web Assets:** Seluruh endpoint API produksi (`health`, `services`, `channels`, `inventory`, `expenses`, `report.csv`, `complaints`, `reviews`) dan **17/17 logo pembayaran PNG resmi** terverifikasi `200 OK` pada `https://laundryku-web.vercel.app`.
- **Android Build:** Signed Release APK ([pbp-kelompok2-final.apk](pbp-kelompok2-final.apk)) terkompilasi bersih (`BUILD SUCCESSFUL`) dengan seluruh 17 logo pembayaran PNG resmi, 5 foto editorial HD, dan 100% paritas fitur Web.
