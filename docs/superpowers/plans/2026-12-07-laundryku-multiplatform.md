# LaundryKu Multi-Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy **LaundryKu Multi-Platform** — a publish-ready, Apple HIG / flagship iPhone-grade laundry platform comprising an **Express.js + Mongoose + MongoDB Atlas** REST API, a **React 18 + Vite + Framer Motion** Web App, and a **Kotlin + Jetpack Compose + Retrofit** Android APK, all synchronized through one live HTTPS API for PBP UMC 2026 UAS.

**Architecture:** Clean monorepo (`backend/`, `web/`, `android/`) isolated in `LaundryKu-Platform/` without modifying the legacy Laravel folder `Jasa Laundry/`. The Express backend exposes a uniform `{ sukses, jumlah, data, pesan }` JSON API deployable on Vercel Serverless (`api/index.js`) with a cached Mongoose singleton connected to MongoDB Atlas, powering both the Vercel React SPA and the Android Retrofit release APK.

**Tech Stack:** Node.js 20+, Express 4, Mongoose 8, MongoDB Atlas, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `google-auth-library`, `vitest`/`supertest` + `mongodb-memory-server`; React 18, Vite 5, React Router 6, Framer Motion, Lucide React, Chart.js; Kotlin, Jetpack Compose BOM 2024.02+, Material 3, Retrofit 2.9.0, OkHttp 4.11.0, Gradle 8.2/8.13, Android SDK 34.

**Spec:** [2026-12-07-laundryku-multiplatform-design.md](file:///c:/Users/hann/OneDrive/Kona/ChatGPT/PBP%20KELOMPOK%202/LaundryKu-Platform/docs/superpowers/specs/2026-12-07-laundryku-multiplatform-design.md)  
**Visual Blueprint:** [LaundryKu_MultiPlatform_Design.figcraft](file:///c:/Users/hann/OneDrive/Kona/ChatGPT/PBP%20KELOMPOK%202/LaundryKu-Platform/design/LaundryKu_MultiPlatform_Design.figcraft)

## Global Constraints

- **Workspace Isolation:** All new code, builds, and report artifacts live strictly inside `c:\Users\hann\OneDrive\Kona\ChatGPT\PBP KELOMPOK 2\LaundryKu-Platform\`; legacy `Jasa Laundry/` is strictly read-only (only copying public image assets and reading env key values into gitignored `.env`).
- **API Contract:** Every REST endpoint returns `{ sukses: boolean, jumlah?: number, data?: any, pesan?: string }` with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `500`) and natural Indonesian user-facing messages (never raw stack traces or Mongoose internals).
- **Security & Secrets:** `.env` and `*.jks` keystore files are strictly gitignored; passwords hashed with `bcryptjs` (cost 10); JWT auth + role RBAC (`member`, `kurir`, `staf`, `admin`); zero demo credentials shown on public UI.
- **Visual & Navigation Law:** Apple HIG / Flagship iOS palette (`#F4F2EE` bg, `#FFFFFF` card, `#EAE7E0` tray, `#156156` teal, `#C86438` terracotta, `#0D5CC2` Wallet pass, `#11181C` ink); Liquid-Glass Floating Bottom Dock with raised `+ Pesan` orb **exclusively** on Member mobile (`< 768px`) with `>= 96px` bottom content clearance; Operational panels use Fixed Sidebar on desktop (`>= 1024px`) and Topbar + Slide-Over Drawer + Stacked Cards on mobile (`< 1024px`) — never both bars together, `0px` horizontal overflow from `320px` to `1440px`; smooth `framer-motion` spring transitions honoring `prefers-reduced-motion`.
- **Android SDK Alignment:** `package com.umc.laundryku`, `compileSdk = 34`, `targetSdk = 34`, `minSdk = 24`, Gradle wrapper matching cached `gradle-8.2` or `gradle-8.13`, `BuildConfig.API_BASE_URL` pointing to live HTTPS API for signed release APK `pbp-kelompok2-final.apk`.

## Review Focus

1. **Unverified registration gate across Web & Android:** A newly registered account with `emailVerifiedAt == null` attempting `POST /api/auth/login` must be rejected with `403`, `{ sukses: false, needsVerification: true, email }` so Web & Android both smoothly route to OTP verification (pinned in Task 2).
2. **Idempotent loyalty points & payment transition race:** Concurrent `POST /api/webhooks/midtrans` and `POST /api/orders/:id/pay/sync` calls on the same paid order must transition `paymentStatus` to `'lunas'` and award `+Math.floor(totalAmount / 1000)` points **exactly once** using an atomic conditional update (pinned in Task 5).
3. **Unpaid COD completion guard:** Calling `PUT /api/orders/:id/status` with `status: 'selesai'` when `paymentStatus !== 'lunas'` must return `400` with a clear Indonesian prompt to confirm cash payment first via `PUT /api/orders/:id/pay/confirm` (pinned in Task 4).
4. **Walk-in guest order null-safety:** Creating a walk-in order with `memberId: null` and `customerEmail: null`, advancing its status, and confirming cash payment must succeed without throwing on `Notification` creation or `User.points` increment (pinned in Task 4).
5. **Mobile navigation & overflow integrity:** On `320px` and `390px` viewports, Member pages must show the floating dock with zero covered buttons (`scrollWidth <= innerWidth`), while Operational panel pages must show zero bottom dock, drawer-only nav, and stacked order cards with zero horizontal table scroll (pinned in Tasks 7 & 8).

---

### Task 1: Monorepo Initialization, Express App Shell, Mongoose Models & Seeder

**Files:**
- Create: `LaundryKu-Platform/.gitignore`
- Create: `LaundryKu-Platform/backend/package.json`
- Create: `LaundryKu-Platform/backend/.env.example`
- Create: `LaundryKu-Platform/backend/vercel.json`
- Create: `LaundryKu-Platform/backend/api/index.js`
- Create: `LaundryKu-Platform/backend/src/config/db.js`
- Create: `LaundryKu-Platform/backend/src/models/User.js`
- Create: `LaundryKu-Platform/backend/src/models/OtpCode.js`
- Create: `LaundryKu-Platform/backend/src/models/Service.js`
- Create: `LaundryKu-Platform/backend/src/models/Voucher.js`
- Create: `LaundryKu-Platform/backend/src/models/Order.js`
- Create: `LaundryKu-Platform/backend/src/models/Notification.js`
- Create: `LaundryKu-Platform/backend/src/models/ActivityLog.js`
- Create: `LaundryKu-Platform/backend/src/middleware/errorHandler.js`
- Create: `LaundryKu-Platform/backend/src/app.js`
- Create: `LaundryKu-Platform/backend/src/server.js`
- Create: `LaundryKu-Platform/backend/src/seed/seed.js`
- Test: `LaundryKu-Platform/backend/src/tests/healthAndSeed.test.js`

**Interfaces:**
- Produces:
  - `connectDB(uri?: string) -> Promise<mongoose.Connection>` (cached singleton in `global.__laundrykuDbPromise`)
  - Mongoose models: `User`, `OtpCode`, `Service`, `Voucher`, `Order`, `Notification`, `ActivityLog`
  - `createApp() -> Express` (mounts middleware, health route, modular routers, and central Indonesian error handler)
  - `seedDatabase() -> Promise<{ users: number, services: number, vouchers: number, orders: number }>` (idempotent)

- [ ] **Step 1: Initialize monorepo `.gitignore` and `backend/package.json`**
  Set up `backend/package.json` (`type: "module"`) with dependencies `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `google-auth-library`, `cors`, `helmet`, `express-rate-limit`, `dotenv` and devDependencies `vitest`, `supertest`, `mongodb-memory-server`, `nodemon`. Install packages via `npm install`.

- [ ] **Step 2: Write failing test `backend/src/tests/healthAndSeed.test.js`**
  ```js
  test('GET /api/health returns 200 with sukses: true and db connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });
  test('seedDatabase is idempotent and creates 8 services, 3 vouchers, 4 role accounts, 3 sample orders', async () => {
    await seedDatabase();
    const second = await seedDatabase();
    expect(second.services).toBeGreaterThanOrEqual(6);
    expect(second.users).toBe(4);
  });
  ```

- [ ] **Step 3: Run test to verify it fails**
  Run: `npx vitest run src/tests/healthAndSeed.test.js`
  Expected: FAIL (modules not found).

- [ ] **Step 4: Implement `db.js`, all 7 Mongoose schemas, `errorHandler.js`, `app.js`, `api/index.js`, `vercel.json`, `server.js`, and `seed.js`**
  Pin exact schema fields from Spec Section 6 (`User.role` enum `['member','kurir','staf','admin']`, `OtpCode` TTL index on `expiresAt`, `Order.memberId` optional/nullable, `Order.status` 9-state enum, `Order.paymentStatus` 5-state enum, `Order.actualWeightKg` optional metadata). `api/index.js` ensures `await connectDB()` before invoking `app(req, res)`.

- [ ] **Step 5: Run tests to verify pass & commit**
  Run: `npx vitest run src/tests/healthAndSeed.test.js`
  Expected: PASS.
  Init git repo in `LaundryKu-Platform/` and commit `"feat(backend): scaffold Express, Mongoose models, and idempotent seeder"`.

---

### Task 2: Backend Auth (Register, Email OTP Anti-Spam, Login, Google GIS ID Token, Forgot/Reset Password, Profile & Addresses)

**Files:**
- Create: `LaundryKu-Platform/backend/src/utils/phone.js`
- Create: `LaundryKu-Platform/backend/src/services/mailService.js`
- Create: `LaundryKu-Platform/backend/src/services/googleAuthService.js`
- Create: `LaundryKu-Platform/backend/src/middleware/auth.js`
- Create: `LaundryKu-Platform/backend/src/routes/auth.js`
- Modify: `LaundryKu-Platform/backend/src/app.js` (mount `/api/auth`)
- Test: `LaundryKu-Platform/backend/src/tests/auth.test.js`

**Interfaces:**
- Consumes: `User`, `OtpCode`, `ActivityLog`
- Produces:
  - `normalizePhone(raw: string) -> string` (`+62`/`62` → `08...`)
  - `requireAuth(req, res, next)` (attaches `req.user` from `Authorization: Bearer <jwt>`)
  - `requireRole(...roles)` (returns `403` Indonesian message if unauthorized)
  - `sendOtpEmail({ to, name, code, purpose })` (multipart HTML + plain text with subject `"{code} adalah kode verifikasi LaundryKu Anda"`, `Auto-Submitted: auto-generated`; safe no-op mock in `NODE_ENV=test`)
  - Endpoints: `POST /api/auth/register`, `POST /api/auth/verify-otp`, `POST /api/auth/resend-otp`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/addresses`, `PUT /api/auth/addresses/:addrId`, `DELETE /api/auth/addresses/:addrId`

- [ ] **Step 1: Write failing test `backend/src/tests/auth.test.js`**
  Assert:
  - Register with `+628123456789` normalizes phone to `08123456789`, creates unverified user, and returns `201`.
  - **Review Focus #1:** `POST /api/auth/login` before OTP verification returns `403` with `sukses: false`, `needsVerification: true`.
  - `POST /api/auth/verify-otp` with valid 6-digit code verifies user and returns JWT + user profile; invalid code increments attempts and rejects after 5 tries.
  - `POST /api/auth/login` with wrong password returns `401` with natural Indonesian message (`"Kata sandi yang kamu masukkan belum sesuai."`) and unregistered account returns `"Email atau nomor HP belum terdaftar."`.
  - `POST /api/auth/forgot-password` + `POST /api/auth/reset-password` resets password and allows login with new password.
  - `POST /api/auth/google` (with injectable verifier stub in test) verifies GIS ID Token, auto-creates verified member, and returns JWT.
  - Address CRUD (`POST/PUT/DELETE /api/auth/addresses`) maintains single `isDefault: true`.

- [ ] **Step 2: Run test to verify fail**
  Run: `npx vitest run src/tests/auth.test.js` -> FAIL.

- [ ] **Step 3: Implement `phone.js`, `mailService.js`, `googleAuthService.js`, `auth.js` middleware, and `routes/auth.js`**
  Ensure duplicate email/phone checks return natural Indonesian field errors; rate-limit auth endpoints lightly outside `NODE_ENV=test`.

- [ ] **Step 4: Run test to verify pass & commit**
  Run: `npx vitest run src/tests/auth.test.js` -> PASS. Commit `"feat(backend): add JWT auth, OTP email verification, Google GIS sign-in, and addresses"`.

---

### Task 3: Backend Services CRUD (`/api/services` + `/api/items` Alias) & Vouchers CRUD

**Files:**
- Create: `LaundryKu-Platform/backend/src/routes/services.js`
- Create: `LaundryKu-Platform/backend/src/routes/vouchers.js`
- Modify: `LaundryKu-Platform/backend/src/app.js` (mount `/api/services`, `/api/items`, `/api/vouchers`)
- Test: `LaundryKu-Platform/backend/src/tests/servicesAndVouchers.test.js`

**Interfaces:**
- Consumes: `Service`, `Voucher`, `ActivityLog`, `requireAuth`, `requireRole`
- Produces:
  - `GET/POST/PUT/DELETE /api/services` and alias `/api/items` (write ops accept both English `name/price/category/unit` and Indonesian `nama/harga/kategori` input keys)
  - `GET /api/vouchers`, `POST /api/vouchers/validate`, `POST/PUT/DELETE /api/vouchers/:id`
  - `calculateVoucherDiscount(voucher, subtotal) -> number`

- [ ] **Step 1: Write failing test `backend/src/tests/servicesAndVouchers.test.js`**
  Assert:
  - Public `GET /api/services` and `GET /api/items` return active services with `{ sukses: true, jumlah, data }`.
  - Member calling `POST /api/services` gets `403`.
  - Admin/Staf calling `POST /api/services` (English fields) and `POST /api/items` (`{ nama, harga, kategori }`) creates documents returning `201`; `PUT` updates and `DELETE` removes returning `200`; invalid ObjectId returns `400`, missing ID returns `404`.
  - `POST /api/vouchers/validate` rejects expired/below-minOrder/exhausted voucher with `400` Indonesian reason and computes capped percentage discount accurately.

- [ ] **Step 2: Run test to verify fail** -> `npx vitest run src/tests/servicesAndVouchers.test.js`.

- [ ] **Step 3: Implement `routes/services.js` and `routes/vouchers.js`**
  Validate numeric fields (`price >= 0`), auto-generate unique `code` if omitted on `/api/items` alias, and record `ActivityLog` on mutations.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run src/tests/servicesAndVouchers.test.js` -> PASS. Commit `"feat(backend): add Services/Items CRUD and Voucher validation endpoints"`.

---

### Task 4: Backend Orders Workflow, RBAC State Machine, Cash Confirmation, Dashboard Stats, Users & Notifications

**Files:**
- Create: `LaundryKu-Platform/backend/src/services/orderService.js`
- Create: `LaundryKu-Platform/backend/src/routes/orders.js`
- Create: `LaundryKu-Platform/backend/src/routes/dashboard.js`
- Create: `LaundryKu-Platform/backend/src/routes/users.js`
- Create: `LaundryKu-Platform/backend/src/routes/notifications.js`
- Modify: `LaundryKu-Platform/backend/src/app.js`
- Test: `LaundryKu-Platform/backend/src/tests/ordersWorkflow.test.js`

**Interfaces:**
- Consumes: `Order`, `Service`, `Voucher`, `User`, `Notification`, `ActivityLog`, `requireAuth`, `requireRole`, `calculateVoucherDiscount`
- Produces:
  - `computeOrderPricing({ items, pickupType, deliveryType, voucherCode })` (server-side lookup of `Service.price`; flat Rp5.000 per courier leg, Rp0 if `subtotal >= 50000` or `dropoff + self_pickup`)
  - `awardLoyaltyPointsOnce(orderId)` (atomic conditional update awarding `+Math.floor(totalAmount / 1000)` only if `memberId != null` and not previously awarded)
  - Endpoints: `GET /api/orders/track/:ticketCode`, `GET/POST /api/orders`, `GET /api/orders/:id`, `PUT /api/orders/:id/status`, `PUT /api/orders/:id/cancel`, `PUT /api/orders/:id/pay/confirm`, `DELETE /api/orders/:id`, `GET /api/dashboard/stats`, `GET/POST/PUT/DELETE /api/users`, `GET /api/notifications`, `PUT /api/notifications/read-all`, `GET /api/logs`

- [ ] **Step 1: Write failing test `backend/src/tests/ordersWorkflow.test.js`**
  Assert:
  - Server-side pricing: `pickup_courier + deliver_courier` with subtotal Rp36.000 adds Rp10.000 ongkir; subtotal Rp55.000 gets Rp0 ongkir; `dropoff` starts at `antrean_cuci`, `pickup_courier` starts at `menunggu_jemput`.
  - Role transition matrix: Kurir claims & moves `menunggu_jemput -> dijemput_kurir -> antrean_cuci`; Staf moves `antrean_cuci -> sedang_dicuci -> setrika_packing -> siap_antar` (recording `actualWeightKg` without changing `totalAmount`) and `courierId` resets to `null` at `siap_antar` for `deliver_courier`.
  - **Review Focus #3:** Attempting `siap_antar -> selesai` or `diantar_kurir -> selesai` while `paymentStatus !== 'lunas'` returns `400`; calling `PUT /api/orders/:id/pay/confirm` (by Kurir/Staf/Admin) sets `paymentStatus: 'lunas'`, awards loyalty points, and then `selesai` succeeds (`200`).
  - **Review Focus #4:** Staf creating a walk-in guest order (`memberId: null, customerEmail: null`), confirming cash payment, and completing it succeeds (`201` -> `200`) with zero crash on notifications/points.
  - Member can delete own `menunggu_jemput` (unpaid) or `dibatalkan` order; Staf/Kurir attempting `DELETE /api/orders/:id` get `403`; Admin can delete any order.
  - `GET /api/orders/track/:ticketCode` returns public tracking status without leaking `customerEmail` or full address.
  - `GET /api/dashboard/stats` returns `omzetLunas`, `activeOrders`, `statusBreakdown`, and `dailyRevenue` (7 days).

- [ ] **Step 2: Run test to verify fail** -> `npx vitest run src/tests/ordersWorkflow.test.js`.

- [ ] **Step 3: Implement `orderService.js`, `routes/orders.js`, `routes/dashboard.js`, `routes/users.js`, and `routes/notifications.js`**
  Enforce strict role transition maps and atomic voucher quota increment `$inc: { usedCount: 1 }` with `usedCount < quota` guard.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run src/tests/ordersWorkflow.test.js` -> PASS. Commit `"feat(backend): add order workflow, RBAC state machine, cash confirm, and dashboard stats"`.

---

### Task 5: Backend Midtrans Core API Sandbox (14 Channels), Status Sync & SHA-512 Webhook

**Files:**
- Create: `LaundryKu-Platform/backend/src/services/midtransService.js`
- Create: `LaundryKu-Platform/backend/src/routes/payments.js`
- Modify: `LaundryKu-Platform/backend/src/app.js` (mount `/api/payments`, `/api/webhooks/midtrans`, and `/api/orders/:id/pay*`)
- Test: `LaundryKu-Platform/backend/src/tests/midtrans.test.js`

**Interfaces:**
- Consumes: `Order`, `Notification`, `ActivityLog`, `awardLoyaltyPointsOnce`, `requireAuth`
- Produces:
  - `MIDTRANS_CHANNELS` (exact 14 verified Sandbox channels + 4 groups + metadata + industry fee rules + simulator URLs: `qris` 0.7% min Rp500 supporting DANA/GoPay/OVO/ShopeePay/M-Banking, `gopay`/`shopeepay` Rp1.500, VA Banks Rp4.000, Alfamart/Indomaret Rp2.500, Akulaku/Kredivo Rp2.000, COD/Cash Rp0)
  - `calculatePaymentFee(channel, baseAmount) -> number`
  - `chargeOrder(order, channel, httpClient?) -> Promise<Order>` (computes `paymentFee` + `grandTotal = totalAmount + paymentFee` server-side, sends `gross_amount: grandTotal` to Midtrans Core API v2 for 14 channels, or marks `cod` / `cash`)
  - `syncPaymentStatus(order, httpClient?) -> Promise<Order>`
  - `verifyMidtransSignature({ order_id, status_code, gross_amount, signature_key }) -> boolean`
  - Endpoints: `GET /api/payments/channels`, `POST /api/orders/:id/pay`, `POST /api/orders/:id/pay/sync`, `POST /api/webhooks/midtrans`

- [ ] **Step 1: Write failing test `backend/src/tests/midtrans.test.js`**
  Assert:
  - `GET /api/payments/channels` returns all 14 channels in 4 groups (`QRIS & E-Wallet`, `Virtual Account Bank`, `Minimarket / Gerai Retail`, `PayLater / Cicilan`).
  - `POST /api/orders/:id/pay` with `qris` (fee `max(500, Math.round(base * 0.007))`), `va_bca` (fee `4000`), `va_mandiri` (`4000`), `alfamart` (`2500`), and `cod` (`0`) computes exact `paymentFee` & `grandTotal`, sends `gross_amount: grandTotal` to Midtrans Core API v2, and extracts `qrUrl`/`qrString`, `vaNumber`, `billerCode`/`billKey`, `paymentCode`, and `simulatorUrl`.
  - `POST /api/webhooks/midtrans` rejects invalid SHA-512 signature (`403`), accepts signed `payment_notif_test_*` ping (`200`), and marks valid `settlement` order as `lunas`.
  - **Review Focus #2:** Firing `POST /api/webhooks/midtrans` (`settlement`) and `POST /api/orders/:id/pay/sync` concurrently awards member loyalty points **exactly once** (never double-counted).

- [ ] **Step 2: Run test to verify fail** -> `npx vitest run src/tests/midtrans.test.js`.

- [ ] **Step 3: Implement `midtransService.js` and `routes/payments.js`**
  Use Node 20 built-in `fetch` + `node:crypto` SHA-512 verification; map all 14 channels identically to our verified Midtrans Sandbox specification; use atomic `Order.findOneAndUpdate({ _id, paymentStatus: { $ne: 'lunas' } }, ...)` before awarding points.

- [ ] **Step 4: Run full backend test suite & commit**
  Run: `npx vitest run` (all 5 test suites PASS). Commit `"feat(backend): add Midtrans Core API 14 channels, status sync, and idempotent webhook"`.

---

### Task 6: Web App Foundation, Apple HIG Design Tokens, Framer Motion Primitives, Public Editorial Pages & Auth

**Files:**
- Create: `LaundryKu-Platform/web/package.json`
- Create: `LaundryKu-Platform/web/vite.config.js`
- Create: `LaundryKu-Platform/web/vercel.json`
- Create: `LaundryKu-Platform/web/.env.example`
- Create: `LaundryKu-Platform/web/index.html`
- Copy assets: `Jasa Laundry/public/images/*` → `LaundryKu-Platform/web/public/images/`
- Create: `LaundryKu-Platform/web/src/styles/tokens.css`
- Create: `LaundryKu-Platform/web/src/styles/components.css`
- Create: `LaundryKu-Platform/web/src/api/client.js`
- Create: `LaundryKu-Platform/web/src/context/AuthContext.jsx`
- Create: `LaundryKu-Platform/web/src/components/MotionPrimitives.jsx` (`PageTransition`, `SegmentedControl` with Framer `layoutId` spring pill, `SpringButton`, `StatusBadge`, `ToastHost`, `BrandMark`)
- Create: `LaundryKu-Platform/web/src/components/PaymentLogo.jsx` (authentic crisp brand SVG badges for all 14 Midtrans channels + DANA & OVO badges for QRIS + COD)
- Create: `LaundryKu-Platform/web/src/layouts/PublicLayout.jsx`
- Create: `LaundryKu-Platform/web/src/pages/public/HomePage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/public/ServicesPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/public/TrackOrderPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/public/FaqPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/auth/LoginPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/auth/RegisterPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/auth/VerifyOtpPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/auth/ForgotPasswordPage.jsx`
- Create: `LaundryKu-Platform/web/src/App.jsx` & `main.jsx`

**Interfaces:**
- Consumes: Backend `/api/auth/*`, `/api/services`, `/api/orders/track/:ticketCode`
- Produces:
  - `api` client (`get`, `post`, `put`, `del` with `VITE_API_URL` & JWT header)
  - `useAuth()` (`user`, `token`, `login`, `logout`, `refreshUser`, `loading`)
  - Reusable iOS-grade primitives: `SegmentedControl`, `SpringButton`, `StatusBadge`, `PaymentLogo`, `PageTransition`, `BottomSheetModal`

- [ ] **Step 1: Scaffold `web/` with Vite + React 18, install `react-router-dom`, `framer-motion`, `lucide-react`, `chart.js`, `react-chartjs-2`, copy LaundryKu images**
- [ ] **Step 2: Build Apple HIG CSS token system (`tokens.css`, `components.css`) and `MotionPrimitives.jsx`**
  Implement `#F4F2EE` canvas, `#FFFFFF` continuous rounded cards (`22px–28px`), `#EAE7E0` segmented trays, `backdrop-filter: blur(24px)` liquid glass, `Poppins` + `Inter` + `JetBrains Mono` Google Fonts, `prefers-reduced-motion` safety, and Framer Motion spring presets (`stiffness: 380, damping: 32`).
- [ ] **Step 3: Implement `api/client.js`, `AuthContext.jsx`, `PublicLayout.jsx`, and Public pages (`HomePage`, `ServicesPage`, `TrackOrderPage`, `FaqPage`)**
  Match FigCraft Page 2A: frosted sticky navbar, split editorial hero with `hero-linen-atelier.jpg` + floating Live Activity glass card, quick resi tracker, editorial photo-scrim service cards loaded live from `GET /api/services`, and 4-step workflow strip.
- [ ] **Step 4: Implement centered non-scrolling Auth pages (`LoginPage`, `RegisterPage`, `VerifyOtpPage`, `ForgotPasswordPage`)**
  Include Google Identity Services sign-in button (`VITE_GOOGLE_CLIENT_ID`), 1-tap `Tempel Kode` clipboard paste + `autocomplete="one-time-code"` on OTP & reset inputs, automatic redirect to `/verify-otp` if login returns `needsVerification: true`.
- [ ] **Step 5: Verify build & commit**
  Run: `npm run build` in `web/` -> Exit 0. Commit `"feat(web): build iOS design tokens, spring motion primitives, public pages, and auth flows"`.

---

### Task 7: Web Member Portal (Floating Liquid-Glass Dock, Order Wizard 4 Steps, Apple Wallet Midtrans 14-Channel Payment, Orders & Profile)

**Files:**
- Create: `LaundryKu-Platform/web/src/layouts/MemberLayout.jsx` (Desktop horizontal topbar; Mobile `< 768px` Floating Liquid-Glass Dock with Framer `layoutId` active pill & raised Forest Teal `+ Pesan` center orb + `pb-28` safe clearance)
- Create: `LaundryKu-Platform/web/src/pages/member/MemberDashboard.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/OrderWizardPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/MemberOrdersPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/OrderDetailPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/PaymentPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/AddressesPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/member/ProfilePage.jsx`
- Modify: `LaundryKu-Platform/web/src/App.jsx` (register `/member/*` protected routes)

**Interfaces:**
- Consumes: `api`, `useAuth`, `MotionPrimitives`, `PaymentLogo`, Backend `/api/services`, `/api/vouchers*`, `/api/orders*`, `/api/payments/channels`, `/api/notifications`
- Produces: Complete Member user journey matching FigCraft Page 3A–3C.

- [ ] **Step 1: Build `MemberLayout.jsx` & `MemberDashboard.jsx`**
  Match FigCraft Page 3A: iOS Large Title greeting, jewel-gradient Live Activity active order card with smooth progress bar, editorial photo-scrim service cards, iOS Grouped Inset List (Promo + Alamat), notification popover, and Floating Liquid-Glass Dock strictly on mobile (`< 768px`).
- [ ] **Step 2: Build `OrderWizardPage.jsx` (4 smooth animated steps)**
  Match FigCraft Page 3B: `1. Pilih Layanan` (disabled Next CTA until >= 1 service selected; pill `- qty +` steppers) → `2. Alamat & Jemput` (Shopee-style saved address cards + inline add-address bottom sheet) → `3. Pengantaran` (`deliver_courier` vs `self_pickup`, auto free delivery >= Rp50.000) → `4. Pembayaran` (voucher validation + summary + Midtrans 14 channels or COD).
- [ ] **Step 3: Build `PaymentPage.jsx`, `MemberOrdersPage.jsx`, `OrderDetailPage.jsx`, `AddressesPage.jsx`, `ProfilePage.jsx`**
  Match FigCraft Page 3C & 6B: Fintech-grade vertical payment selector showing authentic brand logos (QRIS + DANA/GoPay/OVO/ShopeePay, BCA/Mandiri/BNI/BRI/Permata/CIMB/BSI, Alfamart/Indomaret, Akulaku/Kredivo, COD) with transparent per-method `Biaya Layanan`, live itemized receipt (`Subtotal + Ongkir - Voucher + Biaya Layanan = Total Pembayaran`), Metallic Sapphire Apple Wallet Pass for VA banks (`Salin Nomor VA` + `Simulator`), Crisp QRIS Pass (`qrUrl` image + `Salin Kode Midtrans` + `Buka Simulator QRIS`), Mandiri Biller Code/Bill Key, Retail payment code, step-by-step **Cara Pembayaran** accordion, **`Cek Status Pembayaran`** button, order cancellation & deletion (`DELETE /api/orders/:id`) for UAS demo sync, and Bronze/Silver/Gold loyalty tier display.
- [ ] **Step 4: Verify build & commit**
  Run: `npm run build` in `web/` -> Exit 0. Commit `"feat(web): add Member portal with Liquid-Glass dock, 4-step wizard, and Wallet Midtrans UI"`.

---

### Task 8: Web Operational Panel (macOS Sidebar + Mobile Drawer & Stacked Cards, Walk-in Modal, Full CRUD & Analytics)

**Files:**
- Create: `LaundryKu-Platform/web/src/layouts/PanelLayout.jsx` (Desktop `>= 1024px` 248px fixed sidebar with crisp Lucide icons, zero vertical scroll; Mobile `< 1024px` Topbar + Framer Spring Slide-Over Drawer ONLY — **zero bottom dock**)
- Create: `LaundryKu-Platform/web/src/pages/panel/AdminDashboardPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/panel/OrdersQueuePage.jsx` (includes **"Terima Walk-in"** modal, 1-click **"Konfirmasi Tunai Lunas"**, status progression, actual weight input, Admin delete)
- Create: `LaundryKu-Platform/web/src/pages/panel/CourierTasksPage.jsx` (Kurir claim pool + active pickup/delivery + COD confirm)
- Create: `LaundryKu-Platform/web/src/pages/panel/ServicesCrudPage.jsx` (Full CRUD synced with MongoDB & Android)
- Create: `LaundryKu-Platform/web/src/pages/panel/VouchersPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/panel/UsersPage.jsx`
- Create: `LaundryKu-Platform/web/src/pages/panel/ActivityLogsPage.jsx`
- Modify: `LaundryKu-Platform/web/src/App.jsx` (register `/panel/*` role-guarded routes)

**Interfaces:**
- Consumes: `api`, `useAuth`, `MotionPrimitives`, Backend `/api/dashboard/stats`, `/api/orders*`, `/api/services*`, `/api/vouchers*`, `/api/users*`, `/api/logs`
- Produces: Complete Kurir/Staf/Admin operational web portal matching FigCraft Page 2B & 3D.

- [ ] **Step 1: Build `PanelLayout.jsx` and `AdminDashboardPage.jsx`**
  Match FigCraft Page 2B: role-filtered sidebar menu, 4 borderless elevated KPI cards, Chart.js 7-day rounded-bar revenue chart, recent queue preview, and synced catalog summary.
- [ ] **Step 2: Build `OrdersQueuePage.jsx` & `CourierTasksPage.jsx`**
  Desktop table (`>= 768px`) + automatic stacked iOS cards (`< 768px`, **0px horizontal scroll**, Review Focus #5); Apple Segmented Control status filter; `"Terima Walk-in"` modal (`memberId: null`); `"Konfirmasi Tunai Lunas"` button enabling `"Selesaikan"`.
- [ ] **Step 3: Build `ServicesCrudPage.jsx`, `VouchersPage.jsx`, `UsersPage.jsx`, and `ActivityLogsPage.jsx`**
  Full Create/Read/Update/Delete modals with spring animations, immediate state refresh, and natural Indonesian toast feedback.
- [ ] **Step 4: Run Web build + Automated Browser Visual & Responsive QA (`1440px`, `768px`, `390px`, `320px`) & commit**
  Verify `npm run build` exits 0; inspect Member & Operational views in browser ensuring 0 console errors, `0px` horizontal overflow (`scrollWidth <= innerWidth`), zero bar stacking, and working CRUD + Midtrans flow. Commit `"feat(web): add macOS/iOS operational panel with full CRUD and responsive cards"`.

---

### Task 9: Android Mobile App (Kotlin + Jetpack Compose + Material 3 Expressive + Retrofit + Signed APK)

**Files:**
- Create: `LaundryKu-Platform/android/settings.gradle.kts`
- Create: `LaundryKu-Platform/android/build.gradle.kts`
- Create: `LaundryKu-Platform/android/gradle.properties`
- Create: `LaundryKu-Platform/android/gradle/wrapper/gradle-wrapper.properties` (+ wrapper scripts)
- Create: `LaundryKu-Platform/android/app/build.gradle.kts` (`compileSdk = 34`, `targetSdk = 34`, `minSdk = 24`, `BuildConfig.API_BASE_URL`, Compose BOM, Material 3, Navigation Compose, Retrofit 2.9.0, Gson, OkHttp Logging Interceptor 4.11.0, Coil Compose for service images)
- Create: `LaundryKu-Platform/android/app/src/main/AndroidManifest.xml`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/data/SessionManager.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/data/Models.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/data/ApiService.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/data/RetrofitClient.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/ui/theme/Theme.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/ui/viewmodel/LaundryViewModel.kt`
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/ui/screens/AuthScreens.kt` (`LoginScreen`, `RegisterScreen`, `VerifyOtpScreen`)
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/ui/screens/MemberScreens.kt` (`HomeScreen`, `CreateOrderScreen`, `OrdersScreen`, `OrderDetailScreen`, `ProfileScreen`)
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/ui/screens/OperationalScreens.kt` (`OperationalOrdersScreen`, `ManageServicesScreen`, `StatsScreen`)
- Create: `LaundryKu-Platform/android/app/src/main/java/com/umc/laundryku/MainActivity.kt`

**Interfaces:**
- Consumes: Express REST API (`API_BASE_URL`) matching `{ sukses, jumlah, data, pesan }`
- Produces: Installable debug & signed release APK (`pbp-kelompok2-final.apk`) matching FigCraft Page 4 with smooth `AnimatedContent` & `spring` transitions.

- [ ] **Step 1: Scaffold Gradle Kotlin DSL Android project using local cached Gradle & SDK 34**
  Configure `local.properties` (gitignored) pointing to `C:\Users\hann\AppData\Local\Android\Sdk` and generate a local release keystore outside git (`laundryku-release.jks`, gitignored) wired via `keystore.properties` (gitignored) for `assembleRelease`.
- [ ] **Step 2: Implement `data/` layer (`SessionManager`, `Models`, `ApiService`, `RetrofitClient` with `AuthInterceptor` & `HttpLoggingInterceptor`)**
  Cover Auth (`login`, `register`, `verifyOtp`, `resendOtp`, `me`), Services CRUD (`getServices`, `createService`, `updateService`, `deleteService`), Orders CRUD (`getOrders`, `getOrder`, `createOrder`, `updateOrderStatus`, `cancelOrder`, `deleteOrder`), Payments (`payOrder`, `syncPayment`, `confirmCashPayment`), and Stats (`getDashboardStats`).
- [ ] **Step 3: Implement Warm Alabaster & Forest Teal Material 3 Theme + `LaundryViewModel` (StateFlow loading/error/data) + all Screens with Compose Spring Animations**
  Enforce exact role-specific bottom bars from Spec Section 9 (Member: `Beranda/Pesan/Pesanan/Profil`; Kurir: `Tugas/Profil`; Staf & Admin: `Antrean/Layanan/Ringkasan/Profil`, with Delete Order only for Admin/Member). Include `ClipboardManager` copy button & `Intent(ACTION_VIEW)` simulator launcher on `OrderDetailScreen`.
- [ ] **Step 4: Compile & verify APK build (`assembleDebug` & `assembleRelease`) & commit**
  Run: `.\gradlew.bat assembleDebug assembleRelease` with `JAVA_HOME` set to JDK 21.
  Expected: `BUILD SUCCESSFUL` and output APK produced. Commit `"feat(android): add Kotlin Jetpack Compose + Retrofit app matching iOS/Web DNA"`.

---

### Task 10: Cloud Deployment (MongoDB Atlas + Vercel API & Web + Google OAuth), Final Signed APK, Live Cross-Platform QA, UAS `README.md` & Report `.docx`

**Files:**
- Modify: `LaundryKu-Platform/android/app/build.gradle.kts` (set production `API_BASE_URL` to deployed Vercel HTTPS API URL)
- Create: `LaundryKu-Platform/README.md` (strictly matching Modul PBP hal. 109 template)
- Create: `LaundryKu-Platform/Laporan_Praktikum_PBP_Kelompok_2_LaundryKu_MultiPlatform.docx` (and sync copy at `PBP KELOMPOK 2/Laporan_Praktikum_PBP_Kelompok_2_Jasa_Laundry.docx`)

- [ ] **Step 1: Configure MongoDB Atlas `MONGODB_URI`, copy Midtrans/SMTP/Google creds to gitignored `backend/.env`, and run `node src/seed/seed.js` against MongoDB Atlas**
- [ ] **Step 2: Push `LaundryKu-Platform` to GitHub (`yaergraze-ai/laundryku-platform`), deploy `backend/` & `web/` to Vercel, set all Env Vars, and add new Vercel Web origin to Google Cloud Console OAuth 2.0 Client**
- [ ] **Step 3: Update Android `API_BASE_URL` to live HTTPS Vercel API, rebuild signed release APK (`pbp-kelompok2-final.apk`), and run live UAS Cross-Platform Integration QA**
  Execute mandatory UAS demo checks:
  1. `GET https://<api>/api/health` → `200 OK` (`database: "connected"`).
  2. Create service/order via API/Android → verify instant visibility on live Vercel Web after refresh.
  3. Delete test item on live Vercel Web → verify removal via API/Android.
  4. Test Web desktop (`1440px`) + mobile (`390px`, `320px`) live in Chrome (0 console errors, 0 horizontal overflow, Midtrans QRIS & BCA VA charge + copy code).
- [ ] **Step 4: Generate UAS `README.md` (with architecture diagram, endpoints table, deploy links, live screenshots) and updated UMC 2026 `.docx` report, commit & push**
