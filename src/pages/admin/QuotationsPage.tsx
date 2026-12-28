import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Download, Loader2, MessageCircle, Pencil, Plus, Printer, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { addDaysISO, formatDateMY, formatRM, getTodayMY } from '../../lib/format';
import { BUSINESS, buildDocumentWhatsAppUrl } from '../../config/business';
import { createQuotationPdf, downloadOrPrintPdf } from '../../lib/pdfGenerator';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { Booking, Quotation, QuotationStatus } from '../../types/database';

export function QuotationsPage() {
  const { showToast } = useToast();
  const { user, profile } = useAuth();

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Quotation | null>(null);

  const [bookingId, setBookingId] = useState('');
  const [quotationDate, setQuotationDate] = useState(getTodayMY());
  const [validUntil, setValidUntil] = useState(addDaysISO(getTodayMY(), 7));
  const [subtotal, setSubtotal] = useState('0');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [status, setStatus] = useState<QuotationStatus>('Draft');
  const [terms, setTerms] = useState(BUSINESS.terms.join('\n'));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [qRes, bRes] = await Promise.all([
      supabase
        .from('quotations')
        .select('*, booking:bookings(*, customer:customers(*), booking_items(*))')
        .order('created_at', { ascending: false }),
      supabase
        .from('bookings')
        .select('*, customer:customers(*), booking_items(*)')
        .order('created_at', { ascending: false }),
    ]);

    setQuotations((qRes.data ?? []) as Quotation[]);
    setBookings((bRes.data ?? []) as Booking[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    const today = getTodayMY();
    const first = bookings[0];
    setBookingId(first?.id ?? '');
    setQuotationDate(today);
    setValidUntil(addDaysISO(today, 7));
    setSubtotal(String(first?.subtotal ?? 0));
    setDeliveryFee(String(first?.delivery_fee ?? 0));
    setDiscount(String(first?.discount ?? 0));
    setStatus('Draft');
    setTerms(BUSINESS.terms.join('\n'));
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (q: Quotation) => {
    setEditing(q);
    setBookingId(q.booking_id);
    setQuotationDate(q.quotation_date);
    setValidUntil(q.valid_until);
    setSubtotal(String(q.subtotal));
    setDeliveryFee(String(q.delivery_fee));
    setDiscount(String(q.discount));
    setStatus(q.status);
    setTerms(q.terms ?? BUSINESS.terms.join('\n'));
    setNotes(q.notes ?? '');
    setModalOpen(true);
  };

  const handleBookingPick = (id: string) => {
    setBookingId(id);
    const b = bookings.find((x) => x.id === id);
    if (b) {
      setSubtotal(String(b.subtotal));
      setDeliveryFee(String(b.delivery_fee));
      setDiscount(String(b.discount));
    }
  };

  const computedTotal = Math.max(0, Number(subtotal || 0) + Number(deliveryFee || 0) - Number(discount || 0));

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingId) {
      showToast('Please select a booking.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        booking_id: bookingId,
        quotation_date: quotationDate,
        valid_until: validUntil,
        subtotal: Math.max(0, Number(subtotal || 0)),
        delivery_fee: Math.max(0, Number(deliveryFee || 0)),
        discount: Math.max(0, Number(discount || 0)),
        total: computedTotal,
        status,
        terms: terms.trim() || null,
        notes: notes.trim() || null,
      };
      if (editing) {
        const { error } = await supabase.from('quotations').update(payload).eq('id', editing.id);
        if (error) throw error;
        showToast(`Quotation ${editing.quotation_number} updated.`, 'success');
      } else {
        const { data, error } = await supabase
          .from('quotations')
          .insert({ ...payload, created_by: user?.id ?? null })
          .select('quotation_number')
          .single();
        if (error) throw error;
        await supabase.from('activity_logs').insert({
          user_id: user?.id ?? null,
          user_email: profile?.email ?? null,
          action: 'quotation_created',
          entity_type: 'quotation',
          entity_id: data.quotation_number,
          description: `Generated quotation ${data.quotation_number} (${formatRM(computedTotal)})`,
        });
        showToast(`Quotation ${data.quotation_number} created.`, 'success');
      }
      setModalOpen(false);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save quotation.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePdf = (q: Quotation, mode: 'download' | 'print') => {
    const doc = createQuotationPdf(q);
    downloadOrPrintPdf(doc, `${q.quotation_number}.pdf`, mode);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Quotation Generator</h1>
          <p className="text-sm text-slate-400">Create, edit, export branded PDFs, and share via WhatsApp. Unpaid quotations are never counted as revenue.</p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          New Quotation
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
            Loading quotations...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-white/10 bg-black/25 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Quotation No.</th>
                  <th className="px-4 py-3">Booking / Customer</th>
                  <th className="px-4 py-3">Date / Valid Until</th>
                  <th className="px-4 py-3">Grand Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {quotations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">No quotations created yet.</td>
                  </tr>
                ) : (
                  quotations.map((q) => {
                    const cust = q.booking?.customer;
                    return (
                      <tr key={q.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-bold text-blue-300">{q.quotation_number}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{cust?.full_name || '-'}</div>
                          <div className="text-xs text-slate-400">{q.booking?.booking_reference}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">
                          <div>Issued: {formatDateMY(q.quotation_date)}</div>
                          <div className="text-slate-500">Valid: {formatDateMY(q.valid_until)}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-white">{formatRM(q.total)}</td>
                        <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button onClick={() => openEdit(q)} className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white" title="Edit">
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handlePdf(q, 'download')} className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-1.5 text-blue-300 hover:bg-blue-500/20" title="Download PDF">
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handlePdf(q, 'print')} className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white" title="Print PDF">
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            {cust?.phone && (
                              <a
                                href={buildDocumentWhatsAppUrl(
                                  cust.phone,
                                  'Quotation',
                                  q.quotation_number,
                                  cust.full_name,
                                  Number(q.total),
                                  `Booking Ref: ${q.booking?.booking_reference || '-'}\nValid Until: ${formatDateMY(q.valid_until)}`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-300 hover:bg-emerald-500/20"
                                title="Send via WhatsApp"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border border-white/15 bg-[#0c101b] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editing ? `Edit ${editing.quotation_number}` : 'Create Quotation'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-400">Booking *</label>
                <select
                  value={bookingId}
                  onChange={(e) => handleBookingPick(e.target.value)}
                  disabled={Boolean(editing)}
                  className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_reference} — {b.customer?.full_name} ({formatRM(b.total_amount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Quotation Date</label>
                <input type="date" value={quotationDate} onChange={(e) => setQuotationDate(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Valid Until</label>
                <input type="date" min={quotationDate} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Subtotal (RM)</label>
                <input type="number" min="0" step="0.01" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Delivery Fee (RM)</label>
                <input type="number" min="0" step="0.01" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Discount (RM)</label>
                <input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as QuotationStatus)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white">
                  {(['Draft', 'Sent', 'Accepted', 'Expired', 'Rejected'] as QuotationStatus[]).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-between rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-base">
              <span className="font-semibold text-slate-300">Grand Total</span>
              <span className="font-black text-emerald-400">{formatRM(computedTotal)}</span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">Terms &amp; Conditions</label>
              <textarea rows={4} value={terms} onChange={(e) => setTerms(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">Additional Notes</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary-gradient rounded-xl px-5 py-2 text-xs font-bold text-white">
                {saving ? 'Saving...' : 'Save Quotation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
