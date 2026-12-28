import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { addDaysISO, exportToCsv, formatRM, getTodayMY } from '../../lib/format';
import type { Booking, Invoice, Receipt } from '../../types/database';

export function ReportsPage() {
  const [fromDate, setFromDate] = useState(addDaysISO(getTodayMY(), -180));
  const [toDate, setToDate] = useState(getTodayMY());
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customerCount, setCustomerCount] = useState(0);

  useEffect(() => {
    async function loadReports() {
      setLoading(true);
      const [bRes, rRes, iRes, cRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*, customer:customers(full_name), booking_items(*)')
          .gte('start_date', fromDate)
          .lte('start_date', toDate)
          .order('start_date', { ascending: true }),
        supabase
          .from('receipts')
          .select('*')
          .gte('payment_date', fromDate)
          .lte('payment_date', toDate),
        supabase.from('invoices').select('*'),
        supabase.from('customers').select('id', { count: 'exact', head: true }),
      ]);
      setBookings((bRes.data ?? []) as Booking[]);
      setReceipts((rRes.data ?? []) as Receipt[]);
      setInvoices((iRes.data ?? []) as Invoice[]);
      setCustomerCount(cRes.count ?? 0);
      setLoading(false);
    }
    void loadReports();
  }, [fromDate, toDate]);

  const summary = useMemo(() => {
    const collectedRevenue = receipts.reduce((s, r) => s + Number(r.amount_paid), 0);
    const pendingPayments = invoices.reduce(
      (s, i) => s + Math.max(0, Number(i.total) - Number(i.amount_paid)),
      0
    );
    const completedRentals = bookings.filter((b) => b.booking_status === 'Completed').length;
    const eventBookings = bookings.filter((b) => b.booking_type === 'event' || b.booking_type === 'mixed');
    const eventValue = eventBookings
      .filter((b) => b.booking_status !== 'Cancelled')
      .reduce((s, b) => s + Number(b.total_amount), 0);

    // Monthly chart data
    const monthMap = new Map<string, { month: string; bookings: number; revenue: number }>();
    for (const b of bookings) {
      const m = b.start_date.slice(0, 7);
      const cur = monthMap.get(m) ?? { month: m, bookings: 0, revenue: 0 };
      cur.bookings += 1;
      monthMap.set(m, cur);
    }
    for (const r of receipts) {
      const m = r.payment_date.slice(0, 7);
      const cur = monthMap.get(m) ?? { month: m, bookings: 0, revenue: 0 };
      cur.revenue += Number(r.amount_paid);
      monthMap.set(m, cur);
    }

    // Most rented products
    const productMap = new Map<string, { name: string; qty: number; value: number }>();
    for (const b of bookings) {
      if (b.booking_status === 'Cancelled') continue;
      for (const item of b.booking_items ?? []) {
        const cur = productMap.get(item.product_name) ?? { name: item.product_name, qty: 0, value: 0 };
        cur.qty += item.quantity;
        cur.value += Number(item.item_total);
        productMap.set(item.product_name, cur);
      }
    }

    return {
      collectedRevenue,
      pendingPayments,
      completedRentals,
      eventCount: eventBookings.length,
      eventValue,
      monthlyData: Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
      topProducts: Array.from(productMap.values()).sort((a, b) => b.qty - a.qty),
    };
  }, [bookings, receipts, invoices]);

  const handleExportCsv = () => {
    exportToCsv(
      `pablodollah-report-${fromDate}-to-${toDate}.csv`,
      ['Month', 'Bookings Count', 'Collected Revenue (RM)'],
      summary.monthlyData.map((m) => [m.month, m.bookings, m.revenue.toFixed(2)])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Business Reports</h1>
          <p className="text-sm text-slate-400">
            Revenue strictly reflects recorded payment receipts — unpaid quotations are excluded.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#0d1220] p-4">
        <span className="text-xs font-semibold text-slate-400">Date Range:</span>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-1.5 text-xs text-white"
        />
        <span className="text-xs text-slate-500">to</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-1.5 text-xs text-white"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
          Generating report...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-5">
              <div className="text-xs text-slate-400">Collected Revenue</div>
              <div className="mt-2 text-xl font-black text-emerald-400">{formatRM(summary.collectedRevenue)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-5">
              <div className="text-xs text-slate-400">Pending Payments</div>
              <div className="mt-2 text-xl font-black text-amber-300">{formatRM(summary.pendingPayments)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-5">
              <div className="text-xs text-slate-400">Completed Rentals</div>
              <div className="mt-2 text-xl font-black text-white">{summary.completedRentals}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-5">
              <div className="text-xs text-slate-400">Total Customers</div>
              <div className="mt-2 text-xl font-black text-blue-400">{customerCount}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-5">
              <div className="text-xs text-slate-400">Event Rentals ({summary.eventCount})</div>
              <div className="mt-2 text-xl font-black text-rose-400">{formatRM(summary.eventValue)}</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
              <h2 className="mb-4 text-base font-bold text-white">Revenue by Month (MYR)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      formatter={(v: number) => formatRM(v)}
                      contentStyle={{ backgroundColor: '#0c101b', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12 }}
                    />
                    <Bar dataKey="revenue" fill="#e11d48" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
              <h2 className="mb-4 text-base font-bold text-white">Most Rented Products</h2>
              <div className="space-y-3">
                {summary.topProducts.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-400">No rental data in selected range.</p>
                ) : (
                  summary.topProducts.map((p) => (
                    <div key={p.name} className="flex items-center justify-between rounded-xl border border-white/5 bg-black/25 px-4 py-3 text-sm">
                      <div>
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-xs text-slate-400">{p.qty} unit(s) rented</div>
                      </div>
                      <span className="font-bold text-blue-300">{formatRM(p.value)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
