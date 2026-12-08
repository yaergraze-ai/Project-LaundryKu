import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { roleHomePath } from './lib/format.js';

import { PublicLayout } from './layouts/PublicLayout.jsx';
import { MemberLayout } from './layouts/MemberLayout.jsx';
import { PanelLayout } from './layouts/PanelLayout.jsx';

import { HomePage } from './pages/public/HomePage.jsx';
import { ServicesPage } from './pages/public/ServicesPage.jsx';
import { TrackOrderPage } from './pages/public/TrackOrderPage.jsx';
import { FaqPage } from './pages/public/FaqPage.jsx';
import { PrivacyPolicyPage, TermsPage } from './pages/public/LegalPages.jsx';

import { LoginPage, RegisterPage, VerifyOtpPage, ForgotPasswordPage } from './pages/auth/AuthPages.jsx';

import { MemberDashboard } from './pages/member/MemberDashboard.jsx';
import { OrderWizardPage } from './pages/member/OrderWizardPage.jsx';
import { PaymentPage } from './pages/member/PaymentPage.jsx';
import { MemberOrdersPage } from './pages/member/MemberOrdersPage.jsx';
import { OrderDetailPage } from './pages/member/OrderDetailPage.jsx';
import { MemberChatPage } from './pages/member/MemberChatPage.jsx';
import { AddressesPage, ProfilePage } from './pages/member/MemberProfilePages.jsx';
import { MemberComplaintsPage } from './pages/member/MemberComplaintsPage.jsx';
import { MemberPointsPage } from './pages/member/MemberPointsPage.jsx';

import { AdminDashboardPage } from './pages/panel/AdminDashboardPage.jsx';
import { OrdersQueuePage } from './pages/panel/OrdersQueuePage.jsx';
import { CourierTasksPage } from './pages/panel/CourierTasksPage.jsx';
import { ServicesCrudPage } from './pages/panel/ServicesCrudPage.jsx';
import {
  InventoryPage,
  FinanceReportPage,
  ComplaintsPanelPage,
} from './pages/panel/FinanceInventoryPages.jsx';
import {
  VouchersPage,
  UsersPage,
  ChatInboxPage,
  ReviewsPage,
  ActivityLogsPage,
  OutletsPage,
} from './pages/panel/AdminModulesPages.jsx';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function RequireRole({ allowed, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div style={{ padding: 48, textAlign: 'center' }}>Memuat sesi LaundryKu...</div>;
  if (!isAuthenticated) return <Navigate to="/masuk" replace />;
  const effectiveAllowed = allowed?.includes('admin') ? [...allowed, 'superadmin'] : allowed;
  if (effectiveAllowed && !effectiveAllowed.includes(user.role)) {
    return <Navigate to={roleHomePath(user.role)} replace />;
  }
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <ScrollToTop />
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/layanan" element={<ServicesPage />} />
                <Route path="/lacak" element={<TrackOrderPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/privasi" element={<PrivacyPolicyPage />} />
                <Route path="/syarat-ketentuan" element={<TermsPage />} />
              </Route>

              {/* Auth Routes */}
              <Route path="/masuk" element={<LoginPage />} />
              <Route path="/daftar" element={<RegisterPage />} />
              <Route path="/verifikasi-otp" element={<VerifyOtpPage />} />
              <Route path="/lupa-sandi" element={<ForgotPasswordPage />} />

              {/* Member Portal */}
              <Route
                path="/member"
                element={
                  <RequireRole allowed={['member', 'admin', 'staf', 'kurir']}>
                    <MemberLayout />
                  </RequireRole>
                }
              >
                <Route index element={<MemberDashboard />} />
                <Route path="pesan" element={<OrderWizardPage />} />
                <Route path="pesanan" element={<MemberOrdersPage />} />
                <Route path="pesanan/:id" element={<OrderDetailPage />} />
                <Route path="bayar/:id" element={<PaymentPage />} />
                <Route path="chat" element={<MemberChatPage />} />
                <Route path="alamat" element={<AddressesPage />} />
                <Route path="poin" element={<MemberPointsPage />} />
                <Route path="komplain" element={<MemberComplaintsPage />} />
                <Route path="profil" element={<ProfilePage />} />
              </Route>

              {/* Operational Panel (Admin, Staf, Kurir) */}
              <Route
                path="/panel"
                element={
                  <RequireRole allowed={['admin', 'staf', 'kurir']}>
                    <PanelLayout />
                  </RequireRole>
                }
              >
                <Route index element={<RequireRole allowed={['admin', 'staf']}><AdminDashboardPage /></RequireRole>} />
                <Route path="pesanan" element={<RequireRole allowed={['admin', 'staf']}><OrdersQueuePage /></RequireRole>} />
                <Route path="kurir" element={<RequireRole allowed={['kurir', 'staf', 'admin']}><CourierTasksPage /></RequireRole>} />
                <Route path="layanan" element={<RequireRole allowed={['admin', 'staf']}><ServicesCrudPage /></RequireRole>} />
                <Route path="stok" element={<RequireRole allowed={['admin', 'staf']}><InventoryPage /></RequireRole>} />
                <Route path="keuangan" element={<RequireRole allowed={['admin', 'staf']}><FinanceReportPage /></RequireRole>} />
                <Route path="komplain" element={<RequireRole allowed={['admin', 'staf']}><ComplaintsPanelPage /></RequireRole>} />
                <Route path="chat" element={<RequireRole allowed={['admin', 'staf']}><ChatInboxPage /></RequireRole>} />
                <Route path="voucher" element={<RequireRole allowed={['admin']}><VouchersPage /></RequireRole>} />
                <Route path="pengguna" element={<RequireRole allowed={['admin']}><UsersPage /></RequireRole>} />
                <Route path="cabang" element={<RequireRole allowed={['admin']}><OutletsPage /></RequireRole>} />
                <Route path="ulasan" element={<RequireRole allowed={['admin', 'staf']}><ReviewsPage /></RequireRole>} />
                <Route path="aktivitas" element={<RequireRole allowed={['admin', 'staf']}><ActivityLogsPage /></RequireRole>} />
                <Route path="profil" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
