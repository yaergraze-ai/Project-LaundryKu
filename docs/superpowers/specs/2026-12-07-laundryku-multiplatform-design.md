# Design Specification — LaundryKu Multi-Platform (Express + MongoDB + React + Android Kotlin)

**Tanggal:** 7 Desember 2026  
**Mata Kuliah:** Pemrograman Berbasis Platform (PBP) — S1 Teknik Informatika, Universitas Muhammadiyah Cirebon (UMC)  
**Target:** Proyek Web Full-Stack & Proyek Akhir Multi-Platform (UTS & UAS Kelompok 2)  
**Lokasi Workspace:** `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\LaundryKu-Platform`  

---

## 1. Tujuan & Latar Belakang (*Intent & Why*)

Membangun aplikasi layanan laundry online **LaundryKu** dari awal secara bersih sebagai sistem **multi-platform siap publikasi** yang memenuhi seluruh rubrik Modul PBP UMC 2026:

1. **Backend REST API** memakai **Node.js + Express.js + Mongoose + MongoDB Atlas** (menggantikan Laravel + SQL yang sebelumnya tidak sesuai ketentuan backend modul).
2. **Front-End Web** memakai **React 18 + Vite** dengan desain **Tactile Neumorphism** yang matang, responsif penuh (`320px`–`1440px`), dan membenahi seluruh kekurangan navigasi proyek sebelumnya (tidak ada lagi tabrakan *bottom bar* dengan *sidebar*, tidak ada tabel horizontal di mobile, dan alur pengguna jelas tanpa membingungkan).
3. **Aplikasi Mobile Android** memakai **Kotlin + Jetpack Compose + Material 3 + Retrofit** yang mengonsumsi REST API Express + MongoDB yang sama persis, sehingga seluruh data tersinkronisasi *real-time* lintas platform dan dapat di-*build* menjadi file `.apk` *release* siap instal.

Proyek Laravel lama di `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\Jasa Laundry` **tidak disentuh dan tidak diubah** agar tetap aman sebagai cadangan.

---

## 2. Tujuan, Non-Tujuan, dan Anti-Tujuan

### Goals (Target Keberhasilan)
- **Kepatuhan Penuh Modul PBP UMC:** Struktur backend (`models/`, `routes/`, `controllers/`, `server.js`, `.env`), respons JSON seragam `{ sukses, jumlah, data, pesan }`, HTTP status code akurat (`200`, `201`, `400`, `401`, `403`, `404`, `500`), serta skenario demo wajib UAS (*tambah data di Android → refresh Web langsung muncul; ubah/hapus di Web → refresh Android langsung tersinkron*).
- **Kualitas Aplikasi Siap Publikasi:** 4 peran bersih (**Member**, **Kurir**, **Staf Outlet**, **Admin**) + portal **Publik** (Landing Page, Katalog, Lacak Resi, FAQ), Autentikasi JWT + Email OTP + Google OAuth, serta Pembayaran **Midtrans Core API Sandbox (14 metode bayar + logo + salin kode + tombol simulator + sinkron status)** dan COD/Tunai.
- **Desain & UX Responsif Tanpa Cela:**
  - *Bottom Navigation Bar* (dengan *center floating CTA* `Pesan`) tampil **eksklusif** untuk Member di mobile (`< 768px`).
  - Panel Operasional (Kurir, Staf, Admin) memakai *Fixed Left Sidebar* di desktop (`>= 1024px`) dan *Topbar + Slide-Over Drawer* di mobile/tablet (`< 1024px`) — tidak pernah menumpuk dua bar navigasi.
  - Seluruh daftar data otomatis berubah menjadi *stacked cards* pada layar mobile (`< 768px`) tanpa *horizontal scroll*.
  - Menggunakan foto asli LaundryKu (disalin dari `Jasa Laundry/public/images/`) dengan palet hangat *Linen & Forest Teal* (tanpa warna neon/ungu klise AI).
- **Build & Deploy Nyata:** API Express & Web React aktif publik via HTTPS di Vercel, database persisten di MongoDB Atlas, dan file `.apk` Android berhasil dikompilasi secara lokal menggunakan Android SDK yang terpasang.

### Non-Goals (Di Luar Cakupan Awal)
- Tidak membangun ulang *microservice* Rust atau server Socket.IO terpisah (sinkronisasi memakai HTTP REST + *smart auto-refresh* agar stabil di Vercel serverless dan selaras penuh dengan Android Retrofit).
- Tidak membangun aplikasi Desktop JavaFX di dalam proyek ini (fokus penuh pada solusi multi-platform Web + API + Mobile Android sesuai rubrik UAS halaman 108–112).
- Tidak menerbitkan aplikasi ke Google Play Store atau menggunakan Midtrans *Production* (menggunakan Midtrans *Sandbox* + *signed release APK* untuk distribusi GitHub/Drive).

### Anti-Goals (Kegagalan Meski Kode Berjalan)
- *Bottom bar* bertabrakan dengan *sidebar* atau menutupi tombol aksi paling bawah di layar mobile.
- *Horizontal overflow* (`scrollWidth > innerWidth`) di lebar layar `320px` atau `390px`.
- Data Web dan Mobile memakai sumber berbeda atau tidak tersinkron saat di-*refresh*.
- Server backend tertidur (*cold sleep* 30–50 detik) saat demo UAS di depan dosen.
- Pesan error teknis mentah (stack trace, raw MongoDB/Mongoose error) tampil ke pengguna akhir, atau *credential* `.env` ikut ter-*commit* ke GitHub.

---

## 3. Batasan Teknis (*Constraints*)

- **Isolasi Proyek:** Seluruh kode baru berada di `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\LaundryKu-Platform`. Folder `Jasa Laundry` hanya dibaca untuk menyalin aset gambar publik (`hero-linen-atelier.jpg`, `illustration-courier-pickup.jpg`, `service-bedcover-care.jpg`, `service-express-shirt.jpg`, `service-shoe-care.jpg`, `icon-pwa.svg`) dan nilai integrasi (Midtrans, SMTP, Google OAuth) ke file `.env` lokal yang di-*gitignore*.
- **Stack Wajib:**
  - `backend/`: Node.js (ESM/CJS), Express 4, Mongoose 8, MongoDB Atlas, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `cors`, `helmet`, `express-rate-limit`, `dotenv`.
  - `web/`: React 18, Vite 5, React Router 6, Lucide Icons, Chart.js (`react-chartjs-2`), CSS design tokens (*Tactile Neumorphism*).
  - `android/`: Kotlin, Jetpack Compose (BOM 2024.02+), Material 3, Navigation Compose, Retrofit 2.9.0 + Gson + OkHttp Logging Interceptor 4.11.0, `compileSdk = 34`, `targetSdk = 34`, `minSdk = 24`, Gradle wrapper `8.2` atau `8.13` (memanfaatkan Android SDK & Gradle cache yang sudah terpasang lokal di PC).
- **Keamanan & Privasi:** File `.env` wajib masuk `.gitignore`. Password di-hash dengan `bcrypt` (cost 10). JWT disimpan dengan masa berlaku terbatas; seluruh endpoint sensitif dilindungi middleware autentikasi & otorisasi berbasis role (`member`, `kurir`, `staf`, `admin`). Kredensial demo tidak pernah dicetak di halaman publik produksi.
- **Serverless Readiness (Vercel):** `backend/` mengekspor Express `app` lewat `api/index.js` dengan *cached Mongoose connection singleton* (`global.__mongooseConn`) agar koneksi MongoDB Atlas tidak bocor pada Vercel Serverless Functions, dan tetap bisa dijalankan lokal lewat `node src/server.js`.

---

## 4. Pendekatan Arsitektur yang Dipilih (*Approaches*)

| Aspek | Pendekatan 1 — Monorepo + Vercel API & Web + MongoDB Atlas **(Dipilih)** | Pendekatan 2 — Monorepo + Render/Railway API + Vercel Web + MongoDB Atlas |
|---|---|---|
| Struktur Repo | 1 repo bersih (`backend/`, `web/`, `android/`) | 1 repo (`backend/`, `web/`, `android/`) |
| Hosting API | Vercel Serverless Express (HTTPS publik, mis. `laundryku-api.vercel.app`) | Render / Railway always-on Node server |
| Risiko Demo UAS | Sangat rendah — instan merespons, tanpa *sleep delay*, gratis di akun Vercel yang sudah login | Render free tier tidur 30–50 detik saat *idle*; Railway dibatasi kuota kredit |
| Sinkronisasi | REST API + *pull-to-refresh* & *auto-refresh on focus* (100% cocok dengan Retrofit Android) | Mendukung Socket.IO *push* di Web |

**Keputusan User:** Memilih **Pendekatan 1** demi kecepatan setup, keandalan demo live UAS tanpa *cold-sleep*, serta HTTPS otomatis untuk Web dan Android APK.

---

## 5. Arsitektur Sistem & Alur Multi-Platform

```
  [ Web App (React + Vite) ]  <==== HTTPS REST JSON ====>  [ Express.js API (Vercel) ]  <===>  [ MongoDB Atlas ]
   (laundryku-app.vercel.app)                               (laundryku-api.vercel.app)           (Collections)
                                                                     ^       |
  [ Android App (Kotlin Compose) ] <=== HTTPS Retrofit ===> ---------+       +---> Midtrans Core API Sandbox (14 channel)
   (pbp-kelompok2-final.apk)                                                 +---> Gmail SMTP (OTP Anti-Spam)
                                                                             +---> Google OAuth Token Verify
```

### Struktur Direktori Monorepo
```
LaundryKu-Platform/
├── README.md                         # Dokumentasi lengkap sesuai template Modul PBP hal. 109
├── .gitignore
├── docs/superpowers/specs/           # Dokumen desain & rencana
├── backend/                          # Express.js + Mongoose + MongoDB Atlas
│   ├── api/index.js                  # Entry Vercel Serverless Function
│   ├── vercel.json                   # Rewrite semua rute ke api/index.js
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── app.js                    # Konfigurasi Express, CORS, Helmet, Routes, Error Handler
│       ├── server.js                 # Entry lokal (port 3000)
│       ├── config/db.js              # Koneksi Mongoose cached singleton
│       ├── models/                   # User, OtpCode, Service, Voucher, Order, Notification, ActivityLog
│       ├── middleware/               # auth.js (JWT + role guard), validate.js, errorHandler.js
│       ├── services/                 # midtransService.js (14 channel), mailService.js, googleAuthService.js
│       ├── routes/                   # auth, services, orders, payments, vouchers, dashboard, users, notifications
│       ├── seed/seed.js              # Idempotent seeder (layanan, voucher, akun demo, contoh pesanan)
│       └── tests/                    # Automated API tests
├── web/                              # React 18 + Vite (Tactile Neumorphism)
│   ├── vercel.json                   # SPA rewrite fallback ke index.html
│   ├── package.json
│   ├── public/images/                # Foto asli LaundryKu
│   └── src/
│       ├── api/client.js             # Fetch/Axios wrapper dengan JWT interceptor & VITE_API_URL
│       ├── context/AuthContext.jsx   # Session state, login/logout, auto-refresh user
│       ├── styles/                   # tokens.css, neumorphism.css, responsive.css
│       ├── components/               # PaymentLogo, MobileBottomNav, PanelSidebar, StatusBadge, OrderCard, Toast
│       └── pages/
│           ├── public/               # HomePage, ServicesPage, TrackOrderPage, FaqPage
│           ├── auth/                 # LoginPage, RegisterPage, VerifyOtpPage, ForgotPasswordPage
│           ├── member/               # MemberDashboard, OrderWizardPage, MemberOrdersPage, OrderDetailPage, PaymentPage, AddressesPage, ProfilePage
│           └── panel/                # AdminDashboardPage, OrdersQueuePage, ServicesCrudPage, VouchersPage, CourierTasksPage, UsersPage
└── android/                          # Kotlin + Jetpack Compose + Material 3 + Retrofit
    ├── settings.gradle.kts
    ├── build.gradle.kts
    ├── gradle/wrapper/
    └── app/
        ├── build.gradle.kts          # BuildConfig.API_BASE_URL, Compose, Retrofit, Material3
        └── src/main/
            ├── AndroidManifest.xml
            └── java/com/umc/laundryku/
                ├── MainActivity.kt
                ├── data/             # SessionManager, Models, ApiResponse, ApiService, RetrofitClient
                ├── ui/theme/         # Warm Linen & Forest Teal Material 3 Theme
                ├── ui/viewmodel/     # AuthViewModel, LaundryViewModel
                └── ui/screens/       # LoginScreen, RegisterScreen, VerifyOtpScreen, HomeScreen, CreateOrderScreen, OrdersScreen, OrderDetailScreen, ManageServicesScreen, StatsScreen, ProfileScreen
```

---

## 6. Model Data MongoDB (Mongoose)

1. **`User`** (`users`):
   - `name` (String, required), `email` (String, unique, lowercase), `phone` (String, unique, dinormalisasi ke `08...`), `passwordHash` (String), `role` (`enum: ['member', 'kurir', 'staf', 'admin']`, default `'member'`), `googleId` (String, sparse), `emailVerifiedAt` (Date), `points` (Number, default 0), `addresses` (Array of `{ label, recipientName, phone, fullAddress, district, notes, isDefault }`), `isActive` (Boolean, default true), `timestamps: true`.
2. **`OtpCode`** (`otpcodes`):
   - `email`, `codeHash`, `purpose` (`register` | `reset_password`), `attempts` (Number, max 5), `expiresAt` (Date, TTL index 10 menit), `usedAt` (Date).
3. **`Service`** (`services` — entitas katalog utama untuk CRUD Web & Android):
   - `code` (String, unique, uppercase), `name` (String, required), `category` (`kiloan` | `satuan` | `express` | `sepatu_tas` | `bedcover`), `unit` (`kg` | `pcs` | `pasang`), `price` (Number, min 0), `etaHours` (Number, default 24), `description` (String), `imageKey` (String), `isPopular` (Boolean), `isActive` (Boolean, default true), `timestamps: true`.
4. **`Voucher`** (`vouchers`):
   - `code` (String, unique uppercase), `title`, `discountType` (`percent` | `fixed`), `discountValue`, `minOrder`, `maxDiscount`, `quota`, `usedCount`, `expiresAt`, `isActive`, `timestamps: true`.
5. **`Order`** (`orders` — entitas transaksi utama lintas role & lintas platform):
   - `ticketCode` (String, unique, format `LDR-YYMMDD-XXXX`), `memberId` (ObjectId ref `User`, opsional / `null` untuk pesanan walk-in tamu), `customerName` (required), `customerEmail` (opsional untuk walk-in), `customerPhone` (required),
   - `items` (Array of `{ serviceId, serviceName, unit, price, qty, subtotal }`),
   - `pickupType` (`pickup_courier` | `dropoff`), `deliveryType` (`deliver_courier` | `self_pickup`),
   - `pickupAddress`, `pickupSlot`, `deliveryAddress`, `notes`,
   - `subtotal`, `deliveryFee`, `discountAmount`, `voucherCode`, `totalAmount` (subtotal + ongkir - voucher), `paymentFee` (biaya layanan metode bayar sesuai standar industri — dihitung server-side saat charge kanal Midtrans/COD), `grandTotal` (`totalAmount + paymentFee`, dikirim sebagai `gross_amount` ke Midtrans), `actualWeightKg` (metadata catatan berat aktual hasil timbang outlet — tidak mengubah `totalAmount` yang sudah dikunci saat checkout agar tagihan Midtrans tetap konsisten),
   - `status` (`menunggu_jemput` | `dijemput_kurir` | `antrean_cuci` | `sedang_dicuci` | `setrika_packing` | `siap_antar` | `diantar_kurir` | `selesai` | `dibatalkan`),
   - `courierId` (ObjectId ref `User`, nullable), `courierName`,
   - `paymentStatus` (`belum_bayar` | `menunggu_pembayaran` | `lunas` | `kadaluarsa` | `gagal`),
   - `payment`: `{ method, channel, channelLabel, midtransOrderId, transactionId, qrUrl, qrString, vaNumber, billerCode, billKey, paymentCode, redirectUrl, simulatorUrl, grossAmount, paidAt, expiredAt }`,
   - `statusHistory` (Array of `{ status, label, actorName, actorRole, note, at }`),
   - `timestamps: true`.
6. **`Notification`** (`notifications`): `userId`, `title`, `message`, `orderId`, `isRead`, `timestamps: true`.
7. **`ActivityLog`** (`activitylogs`): `actorId`, `actorName`, `actorRole`, `action`, `targetType`, `targetId`, `summary`, `timestamps: true`.

---

## 7. Kontrak REST API (`backend/`)

Semua respons memakai format konsisten sesuai Modul PBP UMC:
```json
{ "sukses": true, "jumlah": 5, "data": [...], "pesan": "..." }
```

### Endpoint Utama
- **System:** `GET /api/health` (cek status API + koneksi MongoDB)
- **Auth:**
  - `POST /api/auth/register` (daftar member + kirim Email OTP 6 digit; akun baru wajib verifikasi OTP sebelum login)
  - `POST /api/auth/verify-otp` & `POST /api/auth/resend-otp`
  - `POST /api/auth/login` (email atau nomor HP + password; menolak akun dengan `emailVerifiedAt == null` sambil memberi flag `needsVerification: true` agar Web & Android otomatis mengarahkan ke layar OTP; akun demo bawaan sudah berstatus terverifikasi)
  - `POST /api/auth/google` (khusus Web: verifikasi **Google Identity Services ID Token** memakai `google-auth-library` + `GOOGLE_CLIENT_ID` di backend dan `VITE_GOOGLE_CLIENT_ID` di Web, otomatis login/register member terverifikasi tanpa perlu redirect cookie lintas domain)
  - `POST /api/auth/forgot-password` & `POST /api/auth/reset-password`
  - `GET /api/auth/me`, `PUT /api/auth/profile`, `POST/PUT/DELETE /api/auth/addresses/:addrId`
- **Services (CRUD Penuh — juga dipasang pada alias `/api/items`):**
  - `GET /api/services` (publik, mendukung `?category=&search=&all=true`)
  - `GET /api/services/:id`
  - `POST /api/services` (Admin/Staf; mendukung field standar `name/price/category/unit` maupun alias modul Indonesia `nama/harga/kategori` agar kompatibel dengan pengujian LKP 4B/LKP 7)
  - `PUT /api/services/:id` (Admin/Staf)
  - `DELETE /api/services/:id` (Admin/Staf)
- **Vouchers:**
  - `GET /api/vouchers` (publik hanya voucher aktif; Admin lihat semua)
  - `POST /api/vouchers/validate` (hitung potongan resmi di server)
  - `POST /api/vouchers`, `PUT /api/vouchers/:id`, `DELETE /api/vouchers/:id` (Admin)
- **Orders (CRUD & Workflow Lintas Role & Platform):**
  - `GET /api/orders/track/:ticketCode` (Publik tanpa login — tampilkan timeline status aman tanpa bocor data pribadi sensitif)
  - `GET /api/orders` (scoped otomatis: Member = miliknya; Kurir = tugas jemput/antar yang sudah diklaimnya + pool tersedia `menunggu_jemput` / `siap_antar` dengan `courierId == null`; Staf/Admin = semua pesanan + filter `?status=&search=`)
  - `GET /api/orders/:id`
  - `POST /api/orders` (Member atau Staf walk-in via modal **"Terima Walk-in"**; seluruh perhitungan dilakukan server-side: **ongkir kurir flat Rp5.000 per leg** — jemput Rp5.000, antar Rp5.000, gratis ongkir jika `subtotal >= Rp50.000`, `dropoff + self_pickup = Rp0` — ditambah validasi diskon voucher; status awal `menunggu_jemput` jika `pickup_courier`, atau langsung `antrean_cuci` jika `dropoff`)
  - `PUT /api/orders/:id/status` (RBAC & state-machine ketat:
    - **Kurir:** klaim & majukan `menunggu_jemput → dijemput_kurir → antrean_cuci` (tahap jemput) dan `siap_antar → diantar_kurir → selesai` (tahap antar). Saat pesanan masuk `siap_antar` dengan `deliver_courier`, `courierId` di-reset ke `null` agar bisa diklaim kurir mana pun yang sedang luang.
    - **Staf:** majukan produksi `antrean_cuci → sedang_dicuci → setrika_packing → siap_antar`, isi catatan `actualWeightKg`, serta `siap_antar → selesai` khusus untuk `deliveryType === 'self_pickup'`.
    - **Admin:** seluruh transisi valid.
    - **Guard `selesai`:** transisi ke `selesai` **wajib** `paymentStatus === 'lunas'`; jika belum lunas, API mengembalikan `400` dengan pesan jelas agar kurir/staf mengonfirmasi bayar tunai dulu.
    - Notifikasi `Notification` hanya dibuat bila `order.memberId != null`.)
  - `PUT /api/orders/:id/cancel` (Member membatalkan saat belum dicuci & belum lunas: `menunggu_jemput`, atau `antrean_cuci` khusus `dropoff`)
  - `DELETE /api/orders/:id` (Admin dapat menghapus pesanan mana saja; Member dapat menghapus pesanan miliknya yang berstatus `dibatalkan` atau belum diproses/belum lunas — mendukung penuh skenario demo UAS; Staf/Kurir tidak diizinkan menghapus pesanan)
- **Payments (Midtrans Core API Sandbox 14 Channel + Biaya Layanan Transparan + COD/Tunai):**
  - `GET /api/payments/channels` (mengembalikan 14 kanal dalam 4 grup beserta **skema biaya layanan standar industri**: `qris` 0,7% min. Rp500 mendukung DANA/GoPay/OVO/ShopeePay/M-Banking, `gopay`/`shopeepay` Rp1.500, semua VA Bank `va_bca`/`va_mandiri`/`va_bni`/`va_bri`/`va_permata`/`va_cimb`/`va_bsi` Rp4.000, `alfamart`/`indomaret` Rp2.500, `akulaku`/`kredivo` Rp2.000, serta `cod`/`cash` Rp0 Gratis)
  - `POST /api/orders/:id/pay` (menerima `{ channel }`, menghitung `paymentFee` & `grandTotal = totalAmount + paymentFee` secara server-side, lalu mengirim `gross_amount: grandTotal` ke Midtrans Core API Sandbox atau menandai `cod`/`cash`)
  - `POST /api/orders/:id/pay/sync` (cek status transaksi real-time ke Midtrans Core API Sandbox; bila berubah menjadi `lunas`, otomatis memberi poin loyalitas +1 poin per Rp1.000 kepada member)
  - `PUT /api/orders/:id/pay/confirm` (Kurir pada pesanan COD yang diklaimnya, Staf di outlet untuk tunai/walk-in, atau Admin mengonfirmasi pembayaran tunai/COD menjadi `lunas`, mencatat `paidAt`, dan menambah poin loyalitas member — tampil sebagai tombol 1-tap **"Konfirmasi Tunai Lunas"** di Web & Android)
  - `POST /api/webhooks/midtrans` (verifikasi SHA-512 signature & update `paymentStatus = 'lunas'` + tambah poin loyalitas member)
- **Dashboard, Users & Notifikasi:**
  - `GET /api/dashboard/stats` (Staf/Admin — KPI total order, omzet lunas, antrean aktif, grafik 7 hari, distribusi status)
  - `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id` (Admin)
  - `GET /api/notifications`, `PUT /api/notifications/read-all`
  - `GET /api/logs` (Admin)

> **Catatan Aturan Poin Loyalitas (Keputusan Desain):** `User.points` bersifat *earn-only* & tampilan tier member (*Bronze* `< 100`, *Silver* `100–499`, *Gold* `>= 500`, otomatis bertambah +1 poin per Rp1.000 setiap pesanan `lunas`). Potongan harga transaksi dikelola melalui fitur **Voucher** agar kalkulasi diskon tetap bersih dan terpusat.

---

## 8. Desain Antarmuka Web (`web/` — React + Vite)

### Sistem Visual (*Apple HIG / Flagship iOS* — Warm Alabaster, Liquid Glass & Deep Teal)
- **Referensi Desain Utama:** [LaundryKu_MultiPlatform_Design.figcraft](file:///c:/Users/hann/OneDrive/Kona/ChatGPT/PBP%20KELOMPOK%202/LaundryKu-Platform/design/LaundryKu_MultiPlatform_Design.figcraft) (4 halaman: Design System, Web Desktop Editorial + macOS Panel, 4 layar iPhone 16 Pro, dan 3 layar Android Expressive).
- **Palet Warna:**
  - Canvas utama (*iOS Grouped BG*): Warm Alabaster `#F4F2EE`
  - Permukaan kartu/panel (*Elevated Card*): Pure White `#FFFFFF` dengan elevasi ambient halus (tanpa bayangan abu-abu berat/kotor) dan continuous rounded corners (`22px–28px`)
  - Tray kontrol (*Segmented Control* & input well): `#EAE7E0` + hairline divider `#E7E3DB`
  - Efek kaca buram (*Liquid Glass*): `rgba(255, 255, 255, 0.85)` + `backdrop-filter: blur(24px)` untuk *Floating Bottom Dock*, navbar publik, dan *sticky checkout bar*
  - Aksen utama: Forest Teal `#156156` (gradasi `#1E7D6F → #0E443C`), soft tint `#E1F2EE`
  - Aksen sekunder: Warm Terracotta `#C86438` (soft tint `#FCECE4`)
  - Kartu Midtrans Wallet Pass: Metallic Sapphire Gradient `#0D5CC2 → #062D66` (BCA VA) dan Crisp QRIS Pass (`#C8102E`)
  - Teks utama: Obsidian `#11181C`; Teks sekunder: `#646E78` (kontras tinggi WCAG AAA/AA).
- **Tipografi & Ikon:** `Poppins` / `Plus Jakarta Sans` (iOS Large Title & heading dengan *tight letter-spacing*) + `Inter` (body & label UI) + `JetBrains Mono` / `Liberation Mono` (resi, VA, OTP) + ikon vektor *crisp* `lucide-react` stroke `1.9px` (bukan lingkaran placeholder).
- **Animasi & Transisi Halus Ala iOS (`framer-motion`):**
  - *Shared-element `layoutId` spring pill* pada seluruh **Apple Segmented Control** (tab kanal Midtrans, filter status, indikator step wizard) dan *active indicator* **Floating Liquid-Glass Dock**.
  - Transisi halaman & perpindahan langkah *Order Wizard* mulus menggunakan `AnimatePresence` dengan fisika pegas (*spring*: `stiffness: 380, damping: 32`) tanpa kedip patah.
  - Umpan balik sentuh taktil (*spring tap scale `0.97`*) pada tombol kapsul, *stepper* jumlah, kartu layanan, dan *center `+ Pesan` orb*; *bottom-sheet spring slide-up* pada modal mobile; serta tetap menghormati `prefers-reduced-motion`.

### Aturan Navigasi Anti-Tabrakan (*Zero-Clutter*)
1. **Halaman Publik (`/`):** Top navbar bersih (maksimal 4 tautan + tombol Masuk/Daftar). Mobile memakai *slide-over menu* penuh — tanpa bottom bar.
2. **Halaman Auth (`/login`, `/register`, `/verify-otp`, `/forgot-password`):** Kartu terpusat di tengah layar dengan *step progression* yang rapi sehingga muat di satu *viewport* tanpa scroll saat mengetik; validasi bahasa Indonesia natural per *field*; tombol 1-tap **`Tempel Kode`** di form OTP.
3. **Portal Member (`/member/...`):**
   - **Desktop (`>= 768px`):** Topbar navigasi horizontal (`Beranda`, `Pesan`, `Pesanan`, `Alamat`, `Profil`) + lonceng notifikasi + menu akun.
   - **Mobile (`< 768px`):** **Floating Tactile Bottom Navigation Bar** 5 slot dengan tombol utama terangkat di tengah (`Beranda`, `Pesanan`, **`+ Pesan`**, `Lacak`, `Profil`), tinggi target sentuh `>= 44px`, indikator aktif halus, dan *bottom safe-area clearance* (`padding-bottom: 96px`) pada konten utama.
4. **Portal Operasional (`/panel/...` — Kurir, Staf, Admin):**
   - **Desktop (`>= 1024px`):** *Fixed Left Sidebar* (240px) dengan grup menu rapi tanpa scroll vertikal berlebih + topbar ringkas.
   - **Mobile/Tablet (`< 1024px`):** Topbar + tombol *Menu* membuka *Slide-Over Drawer*. **Dilarang keras** menampilkan *bottom bar* di panel operasional.
5. **Tabel Responsif:** Seluruh daftar pesanan, layanan, voucher, dan akun memakai tabel di desktop dan otomatis merender kartu vertikal rapi (*mobile cards*) pada `< 768px` sehingga nol *horizontal scroll*.

- **Panel Operasional (Staf/Kurir/Admin):** `OrdersQueuePage` dilengkapi modal **"Terima Walk-in"** (pelanggan datang langsung tanpa wajib akun member) serta tombol 1-klik **"Konfirmasi Tunai Lunas"** sebelum menyelesaikan pesanan COD/tunai.

### Alur Kunci Member
- **Order Wizard 4 Langkah:** `1. Pilih Layanan` (tombol lanjut terkunci sebelum minimal 1 layanan dipilih) → `2. Alamat & Jemput` (pilih kartu alamat tersimpan atau tambah alamat cepat) → `3. Pengantaran` → `4. Pembayaran` (ringkasan total + input voucher + pilih metode Midtrans/COD).
- **Halaman Pembayaran:** Menampilkan daftar metode bayar vertikal bergaya *fintech* Indonesia dengan **logo SVG autentik** (termasuk badge **QRIS · DANA · GoPay · OVO · ShopeePay**, bank VA BCA/Mandiri/BNI/BRI/Permata/CIMB/BSI, Alfamart/Indomaret, Akulaku/Kredivo, dan COD) serta **biaya layanan transparan per metode** yang otomatis merincikan `Subtotal + Ongkir - Diskon Voucher + Biaya Layanan = Total Pembayaran`. QRIS/GoPay menampilkan gambar QR asli + **`Salin Kode Midtrans`** + **`Buka Simulator`**; Virtual Account menampilkan *Apple Wallet Pass* berlogo bank + nomor VA besar + **`Salin Nomor VA`** + tombol simulator bank; Mandiri menampilkan *Biller Code* & *Bill Key*; Alfamart/Indomaret menampilkan *Kode Bayar*; dilengkapi panduan *accordion* **Cara Pembayaran (m-BCA / DANA / GoPay)** dan tombol **`Cek Status Pembayaran`** yang menyinkronkan status lunas secara langsung.

---

## 9. Desain Aplikasi Android (`android/` — Kotlin + Jetpack Compose + Retrofit)

- **Identitas & Animasi:** Nama aplikasi **LaundryKu**, package `com.umc.laundryku`, warna tema Material 3 selaras dengan Web (`#F4F2EE`, `#FFFFFF`, `#156156`, `#C86438`), dilengkapi transisi mulus Jetpack Compose (`AnimatedContent` antar tab/layar, `animateContentSize` pada kartu progres & pembayaran, serta *spring animation* pada indikator bottom bar dan tombol aksi).
- **Konektivitas:** `RetrofitClient` + `OkHttpClient` dengan `AuthInterceptor` (otomatis menyisipkan header `Authorization: Bearer <token>` dari `SessionManager`) dan `HttpLoggingInterceptor` (untuk bukti Logcat di pengujian LKP 7 / UAS). `BASE_URL` dibaca dari `BuildConfig.API_BASE_URL` yang mengarah ke URL HTTPS produksi Vercel API.
- **Alur Layar & Role-Aware Bottom Bar (Selaras 100% dengan RBAC API):**
  - **Auth:** `LoginScreen` (email/HP + password), `RegisterScreen`, dan **`VerifyOtpScreen`** (input 6 digit OTP + *Tempel Kode* + *Kirim Ulang OTP* agar alur registrasi Android konsisten dengan gerbang verifikasi OTP backend; Google Sign-In difokuskan di Web).
  - **Mode Member (Bottom Nav: `Beranda`, `Pesan`, `Pesanan`, `Profil`):**
    - `HomeScreen`: Kartu sambutan, statistik pesanan aktif, promo voucher, daftar layanan dari `GET /api/services` dengan indikator *loading*, *error retry*, dan tombol *refresh*.
    - `CreateOrderScreen`: Pilih layanan + jumlah (`+`/`-`), pilih jemput/antar, alamat, kode voucher opsional, metode bayar → `POST /api/orders` → otomatis menuju `OrderDetailScreen`.
    - `OrdersScreen` & `OrderDetailScreen`: Daftar pesanan milik member, timeline status, instruksi pembayaran Midtrans (nomor VA / kode bayar / QR URL dengan tombol **Salin Kode** ke *clipboard* & **Buka Simulator** di browser HP, plus tombol **Cek Status Bayar**), serta tombol **Batalkan / Hapus Pesanan** (khusus pesanan belum dicuci/dibatalkan).
    - `ProfileScreen`: Detail profil, total poin & tier loyalitas, alamat tersimpan, tombol Logout.
  - **Mode Kurir (Bottom Nav: `Tugas`, `Profil`):**
    - `OrdersScreen` (Khusus Kurir): Daftar tugas jemput (`menunggu_jemput` / `dijemput_kurir`) & antar (`siap_antar` / `diantar_kurir`), tombol **Klaim Tugas**, tombol majukan status leg kurir, dan tombol **Konfirmasi Tunai Lunas** (`PUT /api/orders/:id/pay/confirm`) untuk pesanan COD sebelum menandai `selesai`.
  - **Mode Staf (Bottom Nav: `Antrean`, `Layanan`, `Ringkasan`, `Profil`):**
    - `OrdersScreen` (Operasional Staf): Filter status, input catatan berat aktual, tombol 1-tap majukan status produksi (`Dicuci → Setrika → Siap Antar`), serta konfirmasi bayar tunai untuk *self-pickup* (tanpa tombol hapus pesanan).
    - `ManageServicesScreen`: **CRUD penuh Katalog Layanan** (Tambah, Edit, Hapus) langsung ke `/api/services` — perubahan langsung terlihat saat Web di-*refresh*.
    - `StatsScreen`: Ringkasan KPI omzet lunas & jumlah pesanan dari `GET /api/dashboard/stats`.
  - **Mode Admin (Bottom Nav: `Antrean`, `Layanan`, `Ringkasan`, `Profil`):**
    - Sama seperti Staf ditambah hak penuh **Hapus Pesanan** (`DELETE /api/orders/:id`) dan seluruh transisi status.
- **Output Build:** Signed Release APK `pbp-kelompok2-final.apk` yang di-*compile* langsung lewat Gradle + Android SDK lokal.

---

## 10. Pengujian, Deployment, & Luaran UAS

1. **Verifikasi Otomatis & Manual:**
   - **Backend:** Automated integration tests untuk seluruh endpoint utama (Auth, CRUD Services, CRUD Orders, Payment Midtrans charge/status/webhook signature) + pengujian `curl`/HTTP request.
   - **Web:** `npm run build` tanpa warning fatal + pengujian browser nyata pada viewport `1440px`, `1024px`, `768px`, `390px`, dan `320px` (cek 0 *console error*, 0 *horizontal overflow*, uji alur Member, Staf, Kurir, Admin).
   - **Android:** `./gradlew assembleDebug assembleRelease` sukses 100%, uji sinkronisasi lintas platform (Android ↔ Express API ↔ MongoDB Atlas ↔ Web React).
2. **Deployment Publik:**
   - Push monorepo ke repositori GitHub baru (`laundryku-platform`).
   - Deploy `backend/` ke Vercel (set `MONGODB_URI`, `JWT_SECRET`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, `MAIL_*`, `GOOGLE_CLIENT_ID`).
   - Deploy `web/` ke Vercel (set `VITE_API_URL` ke URL publik API dan `VITE_GOOGLE_CLIENT_ID`).
   - Tambahkan *Authorized JavaScript Origins* domain Vercel Web baru ke klien Google Cloud Console OAuth 2.0 (`LaundryKu`) agar Google Sign-In di Web langsung berjalan mulus.
   - Update `API_BASE_URL` di `android/app/build.gradle.kts` ke URL publik API HTTPS lalu *build* ulang APK *release*.
3. **Dokumentasi & Laporan:**
   - `README.md` lengkap sesuai format Modul halaman 109 (Anggota Tim, Deskripsi, Diagram Arsitektur, Teknologi, Link Deploy, Cara Run Backend/Web/Mobile, Tabel API Endpoints, Screenshot Web & Mobile).
   - Pembuatan laporan baru di `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\LaundryKu-Platform\Laporan_Praktikum_PBP_Kelompok_2_LaundryKu_MultiPlatform.docx` (serta menyinkronkan salinan di folder induk `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\Laporan_Praktikum_PBP_Kelompok_2_Jasa_Laundry.docx`) agar sepenuhnya selaras dengan arsitektur Express + MongoDB + React + Android Kotlin & format UMC 2026 — **tanpa menyentuh folder cadangan `Jasa Laundry/`**.

---

## 11. Hal yang Diserahkan ke Implementor (*Left to Builder*)

- Detail pemecahan komponen React internal, nama file utilitas, dan detail *keyframe* mikro-animasi selama patuh pada sistem token & aturan anti-tabrakan navigasi di Bagian 8.
- Skrip pembuatan *release keystore* lokal Android (`laundryku-release.jks`, disimpan di luar git / masuk `.gitignore`) untuk menandatangani APK *release*.
- Detail *seeding* data awal (6–8 layanan laundry realistis, 3 voucher aktif, 4 akun peran default: Admin, Staf, Kurir, Member, dan 3 pesanan contoh lintas status).

## 12. Keputusan & Kebutuhan Kredensial Saat Eksekusi

- **MongoDB Atlas (`MONGODB_URI`):** Memerlukan *connection string* MongoDB Atlas milik user (dapat dibantu disiapkan/diambil lewat browser saat tahap koneksi database jika belum tersedia).
- **Midtrans Sandbox, SMTP Email OTP, & Google OAuth:** Menggunakan kredensial aktif yang sudah dikonfigurasi di `.env` proyek lama `Jasa Laundry` (disalin ke `backend/.env` lokal dan Vercel Environment Variables, tidak pernah ditulis ke kode atau Git).
- **Identitas Anggota Kelompok 2 (Nama & NIM):** Diisi ke `README.md` dan Cover Laporan setelah user mengonfirmasi (atau memakai *placeholder* rapi yang siap diedit jika belum diberikan).
