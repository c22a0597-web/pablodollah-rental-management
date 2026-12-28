import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Banknote, Download, Loader2, MessageCircle, Plus, Printer, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateMY, formatRM, getTodayMY } from '../../lib/format';
import { buildDocumentWhatsAppUrl } from '../../config/business';
import { createInvoicePdf, downloadOrPrintPdf } from '../../lib/pdfGenerator';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { Booking, Invoice, PaymentMethod } from '../../types/database';

const PAYMENT_METHODS: PaymentMethod[] = [
  'DuitNow QR',
  'Bank Transfer',
  'Online Banking (FPX)',
  'Cash',
  'Card',
  'Other',
];

export function InvoicesPage() {
  const { showToast } = useToast();
  const { user, profile } = useAuth();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);

  // Create invoice form
  const [bookingId, setBookingId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(getTodayMY());
  const [subtotal, setSubtotal] = useState('0');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Record payment (creates Receipt strictly against real payment)
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayMY());
  const [payMethod, setPayMethod] = useState<PaymentMethod>('DuitNow QR');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [iRes, bRes] = await Promise.all([
      supabase
        .from('invoices')
        .select('*, booking:bookings(*, customer:customers(*), booking_items(*))')
        .order('created_at', { ascending: false }),
      supabase
        .from('bookings')
        .select('*, customer:customers(*), booking_items(*)')
        .order('created_at', { ascending: false }),
    ]);

    setInvoices((iRes.data ?? []) as Invoice[]);
    setBookings((bRes.data ?? []) as Booking[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    const first = bookings[0];
    setBookingId(first?.id ?? '');
    setInvoiceDate(getTodayMY());
    setSubtotal(String(first?.subtotal ?? 0));
    setDeliveryFee(String(first?.delivery_fee ?? 0));
    setDiscount(String(first?.discount ?? 0));
    setNotes('');
    setShowCreate(true);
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

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingId) return;
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('invoices')
        .insert({
          booking_id: bookingId,
          invoice_date: invoiceDate,
          subtotal: Math.max(0, Number(subtotal || 0)),
          delivery_fee: Math.max(0, Number(deliveryFee || 0)),
          discount: Math.max(0, Number(discount || 0)),
          total: computedTotal,
          amount_paid: 0,
          payment_status: 'Unpaid',
          notes: notes.trim() || null,
          created_by: user?.id ?? null,
        })
        .select('invoice_number')
        .single();
      if (error) throw error;

      await supabase.from('activity_logs').insert({
        user_id: user?.id ?? null,
        user_email: profile?.email ?? null,
        action: 'invoice_created',
        entity_type: 'invoice',
        entity_id: data.invoice_number,
        description: `Created invoice ${data.invoice_number} (${formatRM(computedTotal)})`,
      });
      showToast(`Invoice ${data.invoice_number} created.`, 'success');
      setShowCreate(false);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create invoice.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openPaymentModal = (inv: Invoice) => {
    const remaining = Math.max(0, Number(inv.total) - Number(inv.amount_paid));
    setPayInvoice(inv);
    setPayAmount(remaining.toFixed(2));
    setPayDate(getTodayMY());
    setPayMethod('DuitNow QR');
    setPayRef('');
    setPayNotes('');
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('Amount received must be greater than RM0.00.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('receipts')
        .insert({
          invoice_id: payInvoice.id,
          payment_date: payDate,
          payment_method: payMethod,
          amount_paid: amt,
          payment_reference: payRef.trim() || null,
          notes: payNotes.trim() || null,
          created_by: user?.id ?? null,
        })
        .select('receipt_number')
        .single();
      if (error) throw error;

      await supabase.from('activity_logs').insert({
        user_id: user?.id ?? null,
        user_email: profile?.email ?? null,
        action: 'payment_recorded',
        entity_type: 'receipt',
        entity_id: data.receipt_number,
        description: `Recorded ${formatRM(amt)} via ${payMethod} against ${payInvoice.invoice_number} -> Receipt ${data.receipt_number}`,
      });
      showToast(`Payment recorded! Official Receipt ${data.receipt_number} issued.`, 'success');
      setPayInvoice(null);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePdf = (inv: Invoice, mode: 'download' | 'print') => {
    const doc = createInvoicePdf(inv);
    downloadOrPrintPdf(doc, `${inv.invoice_number}.pdf`, mode);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Invoice Management</h1>
          <p className="text-sm text-slate-400">Generate invoices and record actual payments to issue official receipts.</p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
            Loading invoices...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-white/10 bg-black/25 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Invoice No.</th>
                  <th className="px-4 py-3">Customer / Ref</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-xs text-slate-400">No invoices created yet.</td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const cust = inv.booking?.customer;
                    const balance = Math.max(0, Number(inv.total) - Number(inv.amount_paid));
                    return (
                      <tr key={inv.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-bold text-rose-300">{inv.invoice_number}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{cust?.full_name || '-'}</div>
                          <div className="text-xs text-slate-400">{inv.booking?.booking_reference}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">{formatDateMY(inv.invoice_date)}</td>
                        <td className="px-4 py-3 font-bold text-white">{formatRM(inv.total)}</td>
                        <td className="px-4 py-3 font-semibold text-emerald-400">{formatRM(inv.amount_paid)}</td>
                        <td className="px-4 py-3 font-semibold text-amber-300">{formatRM(balance)}</td>
                        <td className="px-4 py-3"><StatusBadge status={inv.payment_status} /></td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {balance > 0 && (
                              <button
                                onClick={() => openPaymentModal(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                                title="Record Payment & Issue Receipt"
                              >
                                <Banknote className="h-3.5 w-3.5" />
                                Pay
                              </button>
                            )}
                            <button onClick={() => handlePdf(inv, 'download')} className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-1.5 text-blue-300 hover:bg-blue-500/20" title="Download PDF">
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handlePdf(inv, 'print')} className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white" title="Print PDF">
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            {cust?.phone && (
                              <a
                                href={buildDocumentWhatsAppUrl(
                                  cust.phone,
                                  'Invoice',
                                  inv.invoice_number,
                                  cust.full_name,
                                  Number(inv.total),
                                  `Booking Ref: ${inv.booking?.booking_reference || '-'}\nPayment Status: ${inv.payment_status}\nBalance Due: ${formatRM(balance)}`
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

      {/* Create Invoice Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-lg space-y-4 rounded-3xl border border-white/15 bg-[#0c101b] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create Invoice</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Booking *</label>
                <select value={bookingId} onChange={(e) => handleBookingPick(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white">
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_reference} — {b.customer?.full_name} ({formatRM(b.total_amount)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">Invoice Date</label>
                  <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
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
              </div>
              <div className="flex justify-between rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-base">
                <span className="font-semibold text-slate-300">Invoice Total</span>
                <span className="font-black text-emerald-400">{formatRM(computedTotal)}</span>
              </div>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary-gradient rounded-xl px-5 py-2 text-xs font-bold text-white">
                {saving ? 'Creating...' : 'Create Invoice'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Payment -> Issues Receipt */}
      {payInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleRecordPayment} className="w-full max-w-md space-y-4 rounded-3xl border border-emerald-500/30 bg-[#0c101b] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Record Payment</h2>
                <p className="text-xs text-slate-400">{payInvoice.invoice_number} • Balance: {formatRM(Math.max(0, Number(payInvoice.total) - Number(payInvoice.amount_paid)))}</p>
              </div>
              <button type="button" onClick={() => setPayInvoice(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Amount Received (RM) *</label>
                <input type="number" min="0.01" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Payment Date *</label>
                <input type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Payment Method *</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white">
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Payment Reference (Bank/DuitNow Ref)</label>
                <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="e.g. TXN123456789" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <textarea rows={2} value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
            </div>
            <p className="text-[11px] text-emerald-300">
              Recording this payment automatically issues an Official PDF Receipt and updates invoice/booking payment status.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayInvoice(null)} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500">
                {saving ? 'Issuing Receipt...' : 'Record Payment & Issue Receipt'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
