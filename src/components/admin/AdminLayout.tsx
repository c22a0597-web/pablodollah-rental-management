import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Logo } from '../common/Logo';
import { StatusBadge } from '../common/StatusBadge';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarRange },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/quotations', label: 'Quotations', icon: FileText },
  { to: '/admin/invoices', label: 'Invoices', icon: FileSpreadsheet },
  { to: '/admin/receipts', label: 'Receipts', icon: Receipt },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/products', label: 'Products & Prices', icon: Gamepad2 },
  { to: '/admin/blog', label: 'Blog', icon: BookOpen },
  { to: '/admin/settings', label: 'Settings & Logs', icon: Settings },
];

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/admin">
          <Logo />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="text-slate-400 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-rose-600/25 to-blue-600/20 text-white ring-1 ring-white/15'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="truncate text-sm font-semibold text-white">{profile?.full_name || 'Admin'}</div>
          <div className="truncate text-xs text-slate-400">{profile?.email}</div>
          {profile?.role && (
            <div className="mt-2">
              <StatusBadge status={profile.role} />
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Website
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#07090f] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0a0e19] lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-white/10 bg-[#0a0e19]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#07090f]/90 px-4 backdrop-blur-lg lg:px-8 no-print">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-white/10 p-2 text-slate-300 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-sm font-semibold text-slate-300">Pablodollah Business Management</div>
          <div className="flex items-center gap-3">
            {profile?.role && <StatusBadge status={profile.role} className="hidden sm:inline-flex" />}
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
