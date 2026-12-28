import { useEffect, useMemo, useState, useCallback, type FormEvent } from 'react';
import { Download, History, Loader2, Pencil, Plus, Search, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv, formatDateMY, formatRM, normalizeMyPhone } from '../../lib/format';
import { BUSINESS } from '../../config/business';
import { useToast } from '../../components/common/Toast';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { Booking, Customer, ServiceState } from '../../types/database';

interface CustomerWithStats extends Customer {
  bookings: Booking[];
  totalSpent: number;
}

export function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [historyCust, setHistoryCust] = useState<CustomerWithStats | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formState, setFormState] = useState<ServiceState>('Selangor');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [cRes, bRes] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    ]);

    const cList = (cRes.data ?? []) as Customer[];
    const bList = (bRes.data ?? []) as Booking[];

    const byCustomer = new Map<string, Booking[]>();
    for (const b of bList) {
      const arr = byCustomer.get(b.customer_id) ?? [];
      arr.push(b);
      byCustomer.set(b.customer_id, arr);
    }

    setCustomers(
      cList.map((c) => {
        const cb = byCustomer.get(c.id) ?? [];
        const totalSpent = cb
          .filter((b) => b.booking_status !== 'Cancelled')
          .reduce((sum, b) => sum + Number(b.total_amount), 0);
        return { ...c, bookings: cb, totalSpent };
      })
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.full_name, c.phone, c.email, c.city, c.state, c.address].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const openAdd = () => {
    setEditing(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormCity('');
    setFormAddress('');
    setFormState('Selangor');
    setShowAdd(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setFormName(c.full_name);
    setFormPhone(c.phone);
    setFormEmail(c.email ?? '');
    setFormCity(c.city);
    setFormAddress(c.address);
    setFormState(c.state);
    setShowAdd(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const norm = normalizeMyPhone(formPhone);
      if (!editing) {
        // Avoid duplicates by phone number
        const { data: existing } = await supabase
          .from('customers')
          .select('id, full_name')
          .eq('phone_normalized', norm)
          .maybeSingle();
        if (existing) {
          showToast(`Customer with this phone already exists (${existing.full_name}).`, 'error');
          setSaving(false);
          return;
        }
        const { error } = await supabase.from('customers').insert({
          full_name: formName.trim(),
          phone: formPhone.trim(),
          email: formEmail.trim() || null,
          city: formCity.trim(),
          address: formAddress.trim(),
          state: formState,
        });
        if (error) throw error;
        showToast('Customer added successfully.', 'success');
      } else {
        const { error } = await supabase
          .from('customers')
          .update({
            full_name: formName.trim(),
            phone: formPhone.trim(),
            email: formEmail.trim() || null,
            city: formCity.trim(),
            address: formAddress.trim(),
            state: formState,
          })
          .eq('id', editing.id);
        if (error) throw error;
        showToast('Customer updated.', 'success');
      }
      setShowAdd(false);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save customer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'pablodollah-customers.csv',
      ['Full Name', 'Phone', 'Email', 'Address', 'City', 'State', 'Total Bookings', 'Total Value (RM)', 'Joined Date'],
      filtered.map((c) => [
        c.full_name,
        c.phone,
        c.email ?? '',
        c.address,
        c.city,
        c.state,
        c.bookings.length,
        c.totalSpent.toFixed(2),
        c.created_at.slice(0, 10),
      ])
    );
    showToast('Customers exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Customer Management</h1>
          <p className="text-sm text-slate-400">Deduplicated by normalized Malaysian phone number.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={openAdd}
            className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email, city..."
          className="w-full rounded-xl border border-white/15 bg-[#0d1220] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
            Loading customers...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-white/10 bg-black/25 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Total Value</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">No customers found.</td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{c.full_name}</div>
                        <div className="text-xs text-slate-400">{c.email || 'No email'}</div>
                      </td>
                      <td className="px-4 py-3 font-medium text-blue-300">{c.phone}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <div>{[c.city, c.state].filter(Boolean).join(', ')}</div>
                        <div className="max-w-xs truncate text-slate-500">{c.address}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-white">{c.bookings.length}</td>
                      <td className="px-4 py-3 font-bold text-emerald-400">{formatRM(c.totalSpent)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setHistoryCust(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-blue-200 hover:bg-blue-500/20"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </button>
                          <button
                            onClick={() => openEdit(c)}
                            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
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

      {/* Add/Edit Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg space-y-4 rounded-3xl border border-white/15 bg-[#0c101b] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{editing ? 'Edit Customer' : 'Add New Customer'}</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
              />
              <input
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="Phone Number *"
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
              />
              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="Email (optional)"
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
              />
              <select
                value={formState}
                onChange={(e) => setFormState(e.target.value as ServiceState)}
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
              >
                {BUSINESS.allowedStates.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <input
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                placeholder="City / Area"
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white sm:col-span-2"
              />
              <input
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                placeholder="Full Address"
                className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white sm:col-span-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary-gradient rounded-xl px-5 py-2 text-xs font-bold text-white"
              >
                {saving ? 'Saving...' : 'Save Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* History Modal */}
      {historyCust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0c101b] p-6">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">{historyCust.full_name}</h2>
                <p className="text-xs text-slate-400">
                  {historyCust.phone} • {historyCust.bookings.length} total rental transaction(s)
                </p>
              </div>
              <button onClick={() => setHistoryCust(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {historyCust.bookings.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No booking history yet.</p>
              ) : (
                historyCust.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4"
                  >
                    <div>
                      <div className="font-bold text-rose-300">{b.booking_reference}</div>
                      <div className="text-xs text-slate-400">
                        {formatDateMY(b.start_date)} – {formatDateMY(b.end_date)} ({b.rental_days}d)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={b.booking_status} />
                      <StatusBadge status={b.payment_status} />
                      <span className="font-bold text-white">{formatRM(b.total_amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
