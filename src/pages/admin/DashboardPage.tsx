import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  DollarSign,
  Loader2,
  Users,
  XCircle,
  CalendarRange,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { formatDateMY, formatRM } from '../../lib/format';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { Booking } from '../../types/database';

interface MonthlyPoint {
  month: string;
  bookings: number;
  revenue: number;
}

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    totalBookings: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    outstanding: 0,
  });
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      const [bookingsRes, customersRes, receiptsRes, invoicesRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*, customer:customers(*), booking_items(*)')
          .order('created_at', { ascending: false }),
        supabase.from('customers').select('id', { count: 'exact', head: true }),
        supabase.from('receipts').select('amount_paid, payment_date'),
        supabase.from('invoices').select('total, amount_paid, payment_status'),
      ]);

      const bookings = (bookingsRes.data ?? []) as Booking[];
      const receipts = (receiptsRes.data ?? []) as { amount_paid: number; payment_date: string }[];
      const invoices = (invoicesRes.data ?? []) as { total: number; amount_paid: number; payment_status: string }[];

      // Revenue strictly from ACTUAL recorded receipts (never unpaid quotations)
      const totalRevenue = receipts.reduce((sum, r) => sum + Number(r.amount_paid), 0);
      const outstandingFromInvoices = invoices.reduce(
        (sum, inv) => sum + Math.max(0, Number(inv.total) - Number(inv.amount_paid)),
        0
      );

      setMetrics({
        totalBookings: bookings.length,
        pending: bookings.filter((b) => b.booking_status === 'Pending').length,
        confirmed: bookings.filter((b) => b.booking_status === 'Confirmed').length,
        completed: bookings.filter((b) => b.booking_status === 'Completed').length,
        cancelled: bookings.filter((b) => b.booking_status === 'Cancelled').length,
        totalCustomers: customersRes.count ?? 0,
        totalRevenue,
        outstanding: outstandingFromInvoices,
      });

      // Build 6-month trend
      const buckets = new Map<string, MonthlyPoint>();
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-MY', { month: 'short', year: '2-digit' });
        buckets.set(key, { month: label, bookings: 0, revenue: 0 });
      }
      for (const b of bookings) {
        const key = b.created_at.slice(0, 7);
        const entry = buckets.get(key);
        if (entry) entry.bookings += 1;
      }
      for (const r of receipts) {
        const key = r.payment_date.slice(0, 7);
        const entry = buckets.get(key);
        if (entry) entry.revenue += Number(r.amount_paid);
      }

      setMonthly(Array.from(buckets.values()));
      setRecentBookings(bookings.slice(0, 6));
      setLoading(false);
    }

    void loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
        Loading business overview...
      </div>
    );
  }

  const cards = [
    { label: 'Total Bookings', value: metrics.totalBookings, icon: CalendarRange, color: 'text-blue-400 bg-blue-500/10 border-blue-500/25' },
    { label: 'Pending', value: metrics.pending, icon: CalendarClock, color: 'text-amber-400 bg-amber-500/10 border-amber-500/25' },
    { label: 'Confirmed', value: metrics.confirmed, icon: CalendarCheck, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25' },
    { label: 'Completed', value: metrics.completed, icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25' },
    { label: 'Cancelled', value: metrics.cancelled, icon: XCircle, color: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
    { label: 'Total Customers', value: metrics.totalCustomers, icon: Users, color: 'text-purple-400 bg-purple-500/10 border-purple-500/25' },
    { label: 'Collected Revenue', value: formatRM(metrics.totalRevenue), icon: DollarSign, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25' },
    { label: 'Outstanding Invoices', value: formatRM(metrics.outstanding), icon: AlertTriangle, color: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Dashboard Overview</h1>
          <p className="text-sm text-slate-400">Real-time bookings, customers, and verified payment revenue.</p>
        </div>
        <Link
          to="/admin/bookings"
          className="btn-primary-gradient rounded-xl px-4 py-2 text-xs font-bold text-white"
        >
          Manage Bookings
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#0d1220] p-5 transition hover:border-white/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-black text-white">{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
          <h2 className="text-base font-bold text-white">Bookings (Last 6 Months)</h2>
          <p className="mb-4 text-xs text-slate-400">Monthly inquiry &amp; rental volume</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0c101b', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12 }}
                />
                <Bar dataKey="bookings" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
          <h2 className="text-base font-bold text-white">Collected Revenue (MYR)</h2>
          <p className="mb-4 text-xs text-slate-400">Based strictly on recorded receipts (excludes unpaid quotations)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  formatter={(v: number) => formatRM(v)}
                  contentStyle={{ backgroundColor: '#0c101b', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12 }}
                />
                <Line type="monotone" dataKey="revenue" stroke="#e11d48" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Recent Booking Inquiries</h2>
          <Link to="/admin/bookings" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
            View all →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                <th className="py-3 pr-4">Reference</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Dates</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recentBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    No bookings submitted yet. Inquiries from the public form will appear here automatically.
                  </td>
                </tr>
              ) : (
                recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-semibold text-rose-300">{b.booking_reference}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">{b.customer?.full_name || '-'}</div>
                      <div className="text-xs text-slate-400">{b.customer?.phone || '-'}</div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {formatDateMY(b.start_date)} – {formatDateMY(b.end_date)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-white">{formatRM(b.total_amount)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={b.booking_status} /></td>
                    <td className="py-3"><StatusBadge status={b.payment_status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
