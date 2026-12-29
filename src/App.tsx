import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/common/Toast';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import { HomePage } from './pages/HomePage';
import { BookingSuccessPage } from './pages/BookingSuccessPage';
import { BlogListPage } from './pages/BlogListPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { CustomerAuthPage } from './pages/CustomerAuthPage';
import { CustomerAccountPage } from './pages/CustomerAccountPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { BookingsPage } from './pages/admin/BookingsPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { QuotationsPage } from './pages/admin/QuotationsPage';
import { InvoicesPage } from './pages/admin/InvoicesPage';
import { ReceiptsPage } from './pages/admin/ReceiptsPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { ProductsPage } from './pages/admin/ProductsPage';
import { AdminBlogPage } from './pages/admin/AdminBlogPage';
import { SettingsPage } from './pages/admin/SettingsPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Customer Website */}
            <Route path="/" element={<HomePage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/login" element={<CustomerAuthPage defaultMode="signin" />} />
            <Route path="/signup" element={<CustomerAuthPage defaultMode="signup" />} />
            <Route path="/account" element={<CustomerAccountPage />} />
            <Route path="/booking-success" element={<BookingSuccessPage />} />

            {/* Admin Auth */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="quotations" element={<QuotationsPage />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="receipts" element={<ReceiptsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="blog" element={<AdminBlogPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
