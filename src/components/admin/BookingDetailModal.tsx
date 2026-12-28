import { useState } from 'react';
import { Loader2, MessageCircle, Save, X, FileText, FileSpreadsheet } from 'lucide-react';
import type { Booking, BookingStatus, PaymentStatus, ServiceState } from '../../types/database';
import { formatDateMY, formatRM } from '../../lib/format';
import { BUSINESS, buildBookingWhatsAppUrl } from '../../config/business';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/Toast';
import { StatusBadge } from '../common/StatusBadge';

interface BookingDetailModalProps {
  booking: Booking;
  onClose: () => void;
  onUpdated: () => void;
  onCreateQuotation: (booking: Booking) => void;
  onCreateInvoice: (booking: Booking) => void;
}

const BOOKING_STATUSES: BookingStatus[] = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['Unpaid', 'Deposit Paid', 'Partially Paid', 'Fully Paid'];

export function BookingDetailModal({
  booking,
  onClose,
  onUpdated,
  onCreateQuotation,
  onCreateInvoice,
}: BookingDetailModalProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [bookingStatus, setBookingStatus] = useState<BookingStatus>(booking.booking_status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(booking.payment_status);
  const [deliveryFee, setDeliveryFee] = useState(String(booking.delivery_fee ?? 0));
  const [discount, setDiscount] = useState(String(booking.discount ?? 0));
  const [internalNotes, setInternalNotes] = useState(booking.internal_notes ?? '');
  const [custName, setCustName] = useState(booking.customer?.full_name ?? '');
  const [custPhone, setCustPhone] = useState(booking.customer?.phone ?? '');
  const [custEmail, setCustEmail] = useState(booking.customer?.email ?? '');
  const [address, setAddress] = useState(booking.address ?? '');
  const [city, setCity] = useState(booking.city ?? '');
  const [state, setState] = useState<ServiceState>(booking.state);
  const [saving, setSaving] = useState(false);

  const computedTotal = Math.max(
    0,
    Number(booking.subtotal) + Number(deliveryFee || 0) - Number(discount || 0)
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      if (booking.customer_id) {
        const { error: custErr } = await supabase
          .from('customers')
          .update({
            full_name: custName.trim(),
            phone: custPhone.trim(),
            email: custEmail.trim() || null,
            address: address.trim(),
            city: city.trim(),
            state,
          })
          .eq('id', booking.customer_id);
        if (custErr) throw custErr;
      }

      const { error: bkErr } = await supabase
        .from('bookings')
        .update({
          booking_status: bookingStatus,
          payment_status: paymentStatus,
          delivery_fee: Math.max(0, Number(deliveryFee || 0)),
          discount: Math.max(0, Number(discount || 0)),
          total_amount: computedTotal,
          address: address.trim(),
          city: city.trim(),
          state,
          internal_notes: internalNotes.trim() || null,
        })
        .eq('id', booking.id);
      if (bkErr) throw bkErr;

      await supabase.from('activity_logs').insert({
        user_id: user?.id ?? null,
        user_email: profile?.email ?? null,
        action: 'booking_updated',
        entity_type: 'booking',
        entity_id: booking.id,
        description: `Updated booking ${booking.booking_reference} -> Status: ${bookingStatus}, Payment: ${paymentStatus}, Total: ${formatRM(computedTotal)}`,
      });

      showToast(`Booking ${booking.booking_reference} updated.`, 'success');
      onUpdated();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update booking.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const whatsappFollowup = buildBookingWhatsAppUrl({
    bookingReference: booking.booking_reference,
    customerName: custName,
    phone: custPhone,
    location: [address, city, state].filter(Boolean).join(', '),
    items: (booking.booking_items ?? []).map((i) => ({
      product_name: i.product_name,
      quantity: i.quantity,
      category: i.category,
      item_total: i.item_total,
    })),
    startDate: booking.start_date,
    endDate: booking.end_date,
    rentalDays: booking.rental_days,
    deliveryMethod: booking.delivery_method,
    totalAmount: computedTotal,
    notes: booking.notes ?? undefined,
  });

  // Direct customer phone link
  const custDigits = custPhone.replace(/\D/g, '');
  const custWaNumber = custDigits.startsWith('60') ? custDigits : custDigits.startsWith('0') ? `60${custDigits.slice(1)}` : custDigits;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0c101b] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-black text-white">{booking.booking_reference}</h2>
              <StatusBadge status={bookingStatus} />
              <StatusBadge status={paymentStatus} />
              <StatusBadge status={booking.booking_type} />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Submitted {formatDateMY(booking.created_at)} • {formatDateMY(booking.start_date)} – {formatDateMY(booking.end_date)} ({booking.rental_days}d)
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status & Pricing */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Booking Status</label>
            <select
              value={bookingStatus}
              onChange={(e) => setBookingStatus(e.target.value as BookingStatus)}
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            >
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Payment Status</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Delivery Fee (RM)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Discount (RM)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        {/* Editable Customer Details */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-400">Customer Details</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Full Name"
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
            <input
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="Phone"
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
            <input
              value={custEmail}
              onChange={(e) => setCustEmail(e.target.value)}
              placeholder="Email (optional)"
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
            <select
              value={state}
              onChange={(e) => setState(e.target.value as ServiceState)}
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            >
              {BUSINESS.allowedStates.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City / Area"
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Address"
              className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        {/* Booked Items */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400">Selected Products</span>
            <span className="text-xs text-slate-400">
              {booking.delivery_method === 'delivery' ? 'Delivery' : 'Self-Pickup'}
            </span>
          </div>
          <div className="space-y-2">
            {(booking.booking_items ?? []).map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-200">
                  {item.product_name} × {item.quantity}{' '}
                  <span className="text-xs text-slate-500">({formatRM(item.unit_price)})</span>
                </span>
                <span className="font-semibold text-white">{formatRM(item.item_total)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-base">
            <span className="font-semibold text-slate-300">Grand Total</span>
            <span className="font-black text-emerald-400">{formatRM(computedTotal)}</span>
          </div>
        </div>

        {/* Notes */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Customer Notes</label>
            <div className="min-h-[76px] rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-300">
              {booking.event_date && (
                <div className="mb-1 font-semibold text-rose-300">Event Date: {formatDateMY(booking.event_date)}</div>
              )}
              {booking.event_details && <div className="mb-1">{booking.event_details}</div>}
              <div>{booking.notes || 'No customer notes.'}</div>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-400">Internal Admin Notes</label>
            <textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Deposit check, IC verified, console unit assigned..."
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white placeholder-slate-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onCreateQuotation(booking)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/20"
            >
              <FileText className="h-3.5 w-3.5" />
              Create Quotation
            </button>
            <button
              onClick={() => onCreateInvoice(booking)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Create Invoice
            </button>
            <a
              href={`https://wa.me/${custWaNumber}`}
              target="_blank"
              rel="noreferrer"
              title={whatsappFollowup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Customer
            </a>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
