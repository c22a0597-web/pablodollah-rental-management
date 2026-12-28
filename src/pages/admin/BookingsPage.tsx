import { useEffect, useMemo, useState, useCallback } from 'react';
import { Eye, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { addDaysISO, formatDateMY, formatRM, getTodayMY } from '../../lib/format';
import { BUSINESS } from '../../config/business';
import { StatusBadge } from '../../components/common/StatusBadge';
import { BookingDetailModal } from '../../components/admin/BookingDetailModal';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { Booking, Product } from '../../types/database';

export function BookingsPage() {
  const { showToast } = useToast();
  const { user, profile, isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [bRes, pRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, customer:customers(*), booking_items(*)')
        .order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('sort_order', { ascending: true }),
    ]);

    if (bRes.error) {
      showToast(bRes.error.message, 'error');
    } else {
      setBookings((bRes.data ?? []) as Booking[]);
    }
    setProducts((pRes.data ?? []) as Product[]);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.booking_status !== statusFilter) return false;
      if (dateFilter && b.start_date !== dateFilter && b.end_date !== dateFilter) return false;
      if (productFilter !== 'All') {
        const hasProd = (b.booking_items ?? []).some((i) => i.product_id === productFilter);
        if (!hasProd) return false;
      }
      if (q) {
        const hay = [
          b.booking_reference,
          b.customer?.full_name,
          b.customer?.phone,
          b.state,
          b.city,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, search, statusFilter, productFilter, dateFilter]);

  const handleCreateQuotation = async (booking: Booking) => {
    const today = getTodayMY();
    const { data, error } = await supabase
      .from('quotations')
      .insert({
        booking_id: booking.id,
        quotation_date: today,
        valid_until: addDaysISO(today, 7),
        subtotal: booking.subtotal,
        delivery_fee: booking.delivery_fee,
        discount: booking.discount,
        total: booking.total_amount,
        status: 'Draft',
        terms: BUSINESS.terms.join('\n'),
        created_by: user?.id ?? null,
      })
      .select('quotation_number')
      .single();

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await supabase.from('activity_logs').insert({
      user_id: user?.id ?? null,
      user_email: profile?.email ?? null,
      action: 'quotation_created',
      entity_type: 'quotation',
      entity_id: data.quotation_number,
      description: `Created quotation ${data.quotation_number} for booking ${booking.booking_reference}`,
    });
    showToast(`Quotation ${data.quotation_number} created!`, 'success');
    setSelected(null);
    navigate('/admin/quotations');
  };

  const handleCreateInvoice = async (booking: Booking) => {
    const today = getTodayMY();
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        booking_id: booking.id,
        invoice_date: today,
        due_date: booking.start_date,
        subtotal: booking.subtotal,
        delivery_fee: booking.delivery_fee,
        discount: booking.discount,
        total: booking.total_amount,
        amount_paid: 0,
        payment_status: 'Unpaid',
        created_by: user?.id ?? null,
      })
      .select('invoice_number')
      .single();

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await supabase.from('activity_logs').insert({
      user_id: user?.id ?? null,
      user_email: profile?.email ?? null,
      action: 'invoice_created',
      entity_type: 'invoice',
      entity_id: data.invoice_number,
      description: `Created invoice ${data.invoice_number} for booking ${booking.booking_reference}`,
    });
    showToast(`Invoice ${data.invoice_number} created!`, 'success');
    setSelected(null);
    navigate('/admin/invoices');
  };

  const handleDelete = async (booking: Booking) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`Delete booking ${booking.booking_reference}? This cannot be undone.`)) return;
    const { error } = await supabase.from('bookings').delete().eq('id', booking.id);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    showToast(`Booking ${booking.booking_reference} deleted.`, 'info');
    void loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Booking Management</h1>
          <p className="text-sm text-slate-400">Search, filter, confirm, complete, and issue quotations/invoices.</p>
        </div>
        <button
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#0d1220] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref or customer..."
            className="w-full rounded-xl border border-white/15 bg-[#07090f] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
        >
          <option value="All">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.product_name}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
            Loading bookings...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-white/10 bg-black/25 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Booking Ref</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Rental Dates</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                      No matching bookings found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-bold text-rose-300">{b.booking_reference}</div>
                        <div className="mt-1"><StatusBadge status={b.booking_type} /></div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{b.customer?.full_name || '-'}</div>
                        <div className="text-xs text-slate-400">{b.customer?.phone || '-'}</div>
                        <div className="text-[11px] text-slate-500">{b.state}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {(b.booking_items ?? []).map((item) => (
                          <div key={item.id}>
                            {item.product_name} ×{item.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <div>{formatDateMY(b.start_date)}</div>
                        <div className="text-slate-500">to {formatDateMY(b.end_date)} ({b.rental_days}d)</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-white">{formatRM(b.total_amount)}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.booking_status} /></td>
                      <td className="px-4 py-3"><StatusBadge status={b.payment_status} /></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelected(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-blue-200 hover:bg-blue-500/20"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </button>
                          {isSuperAdmin && (
                            <button
                              onClick={() => void handleDelete(b)}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                              title="Delete (Super Admin)"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <BookingDetailModal
          booking={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => void loadData()}
          onCreateQuotation={handleCreateQuotation}
          onCreateInvoice={handleCreateInvoice}
        />
      )}
    </div>
  );
}
