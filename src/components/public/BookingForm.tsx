import { useMemo, useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Check,
  Loader2,
  MapPin,
  Minus,
  PartyPopper,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  AlertCircle,
} from 'lucide-react';
import type { DeliveryMethod, Product, ServiceState } from '../../types/database';
import { BUSINESS, buildBookingWhatsAppUrl } from '../../config/business';
import { addDaysISO, calculateRentalDays, formatRM, getTodayMY } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface BookingFormProps {
  products: Product[];
  preselectedProductId: string | null;
  onClearPreselect: () => void;
}

export function BookingForm({ products, preselectedProductId, onClearPreselect }: BookingFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = useMemo(() => getTodayMY(), []);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState<ServiceState>('Selangor');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDaysISO(today, 1));
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [eventDate, setEventDate] = useState(today);
  const [eventDetails, setEventDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.email && !email) setEmail(user.email);
      const metaName = user.user_metadata?.full_name as string | undefined;
      const metaPhone = user.user_metadata?.phone as string | undefined;
      if (metaName && !fullName) setFullName(metaName);
      if (metaPhone && !phone) setPhone(metaPhone);
    }
  }, [user, email, fullName, phone]);

  useEffect(() => {
    if (preselectedProductId) {
      setSelectedQty((prev) => ({
        ...prev,
        [preselectedProductId]: prev[preselectedProductId] || 1,
      }));
      onClearPreselect();
    }
  }, [preselectedProductId, onClearPreselect]);

  const personalProducts = products.filter((p) => p.category === 'personal');
  const eventProducts = products.filter((p) => p.category === 'event');
  const addonProducts = products.filter((p) => p.category === 'addon');

  const toggleProduct = (productId: string) => {
    setSelectedQty((prev) => {
      const next = { ...prev };
      if (next[productId]) {
        delete next[productId];
      } else {
        next[productId] = 1;
      }
      return next;
    });
  };

  const adjustQty = (productId: string, delta: number) => {
    setSelectedQty((prev) => {
      const current = prev[productId] || 0;
      const nextQty = Math.min(10, Math.max(0, current + delta));
      const next = { ...prev };
      if (nextQty <= 0) delete next[productId];
      else next[productId] = nextQty;
      return next;
    });
  };

  const rentalDays = calculateRentalDays(startDate, endDate);
  const dateInvalid = !startDate || !endDate || endDate < startDate || startDate < today;

  const lineItems = useMemo(() => {
    return Object.entries(selectedQty)
      .map(([productId, quantity]) => {
        const product = products.find((p) => p.id === productId);
        if (!product || quantity <= 0) return null;
        const unitPrice = product.category === 'event' ? Number(product.event_price) : Number(product.daily_price);
        const daysMultiplier = product.category === 'personal' ? Math.max(1, rentalDays) : 1;
        const itemTotal = unitPrice * quantity * daysMultiplier;
        return { product, quantity, unitPrice, daysMultiplier, itemTotal };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [selectedQty, products, rentalDays]);

  const hasEventSelected = lineItems.some((item) => item.product.category === 'event');
  const estimatedTotal = lineItems.reduce((sum, item) => sum + item.itemTotal, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 15) {
      setError('Please enter a valid Malaysian phone number (e.g. 01165252900).');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (state !== 'Selangor' && state !== 'Kuala Lumpur') {
      setError('Service is currently available in Selangor and Kuala Lumpur ONLY.');
      return;
    }
    if (deliveryMethod === 'delivery' && address.trim().length < 5) {
      setError('Please enter your delivery address in Selangor or Kuala Lumpur.');
      return;
    }
    if (lineItems.length === 0) {
      setError('Please select at least one console, event package, or add-on.');
      return;
    }
    if (startDate < today) {
      setError('Rental start date cannot be in the past.');
      return;
    }
    if (endDate < startDate) {
      setError('Return date cannot be earlier than the rental start date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address:
          address.trim() ||
          (deliveryMethod === 'self_pickup' ? 'Self-Pickup at Bandar Mahkota Cheras, Selangor' : ''),
        city: city.trim() || undefined,
        state,
        startDate,
        endDate,
        eventDate: hasEventSelected ? eventDate : undefined,
        eventDetails: hasEventSelected ? eventDetails.trim() || undefined : undefined,
        deliveryMethod,
        notes: notes.trim() || undefined,
        items: lineItems.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      };

      const { data, error: fnError } = await supabase.functions.invoke('submit-booking', {
        body: payload,
      });

      if (fnError) {
        throw new Error(fnError.message || 'Could not submit booking.');
      }
      if (!data || data.error || !data.bookingReference) {
        throw new Error(data?.error || 'Booking submission failed. Please try again.');
      }

      const locationStr = [payload.address, payload.city, payload.state].filter(Boolean).join(', ');
      const whatsappUrl = buildBookingWhatsAppUrl({
        bookingReference: data.bookingReference,
        customerName: payload.fullName,
        phone: payload.phone,
        location: locationStr,
        items: data.items,
        startDate: data.startDate,
        endDate: data.endDate,
        rentalDays: data.rentalDays,
        deliveryMethod: data.deliveryMethod,
        totalAmount: data.totalAmount,
        notes:
          hasEventSelected && eventDetails.trim()
            ? `Event Date: ${eventDate}\nEvent Details: ${eventDetails.trim()}${notes.trim() ? `\n${notes.trim()}` : ''}`
            : notes.trim(),
      });

      navigate('/booking-success', {
        state: {
          bookingReference: data.bookingReference,
          customerName: payload.fullName,
          phone: payload.phone,
          location: locationStr,
          startDate: data.startDate,
          endDate: data.endDate,
          rentalDays: data.rentalDays,
          deliveryMethod: data.deliveryMethod,
          totalAmount: data.totalAmount,
          items: data.items,
          whatsappUrl,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderProductCheckboxCard = (product: Product, color: 'blue' | 'rose' | 'cyan') => {
    const qty = selectedQty[product.id] || 0;
    const isSelected = qty > 0;
    const price = product.category === 'event' ? product.event_price : product.daily_price;
    const priceSuffix = product.category === 'personal' ? '/day' : product.category === 'event' ? '/event' : '';

    const activeRing =
      color === 'rose'
        ? 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40'
        : color === 'cyan'
          ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40'
          : 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/40';

    const checkBg =
      color === 'rose' ? 'bg-rose-500 border-rose-500' : color === 'cyan' ? 'bg-cyan-500 border-cyan-500' : 'bg-blue-500 border-blue-500';

    return (
      <div
        key={product.id}
        className={`rounded-2xl border p-4 transition ${
          isSelected ? activeRing : 'border-white/10 bg-[#0d1220] hover:border-white/25'
        }`}
      >
        <div
          onClick={() => toggleProduct(product.id)}
          role="checkbox"
          aria-checked={isSelected}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              toggleProduct(product.id);
            }
          }}
          className="flex cursor-pointer items-start justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                isSelected ? checkBg : 'border-white/25 bg-black/40'
              }`}
            >
              {isSelected && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
            </div>
            <div>
              <div className="text-sm font-bold text-white">{product.product_name}</div>
              <div className="mt-0.5 text-xs font-semibold text-slate-300">
                {formatRM(price).replace('.00', '')}
                <span className="font-normal text-slate-400">{priceSuffix}</span>
              </div>
            </div>
          </div>
        </div>

        {isSelected && (
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-xs font-medium text-slate-300">Quantity</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustQty(product.id, -1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-black/40 text-white hover:bg-white/10"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-white">{qty}</span>
              <button
                type="button"
                onClick={() => adjustQty(product.id, 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-black/40 text-white hover:bg-white/10"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section id="booking" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-rose-300">
            <Sparkles className="h-3.5 w-3.5" />
            Instant Booking Inquiry
          </span>
          <h2 className="mt-4 text-3xl font-black text-white sm:text-4xl">Book Your Gaming Rental</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 sm:text-base">
            Select your consoles or event packages, review your estimated total, and submit. Your booking is saved first before redirecting to WhatsApp.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Left Form Columns */}
          <div className="space-y-8 lg:col-span-8">
            {/* Step 1: Product Selection */}
            <div className="rounded-3xl border border-white/10 bg-[#0a0e19] p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-lg font-bold text-white">
                <ShoppingBag className="h-5 w-5 text-rose-500" />
                1. Select Products &amp; Packages
              </div>
              <p className="mt-1 text-xs text-slate-400">You can select one or multiple consoles, event packages, and add-ons.</p>

              <div className="mt-6">
                <div className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-400">Personal Rental (Per Day)</div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {personalProducts.map((p) => renderProductCheckboxCard(p, 'blue'))}
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-400">Event Rental (Per Event)</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {eventProducts.map((p) => renderProductCheckboxCard(p, 'rose'))}
                </div>
              </div>

              {addonProducts.length > 0 && (
                <div className="mt-6">
                  <div className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-400">Add-Ons</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addonProducts.map((p) => renderProductCheckboxCard(p, 'cyan'))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Rental Dates & Delivery */}
            <div className="rounded-3xl border border-white/10 bg-[#0a0e19] p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-lg font-bold text-white">
                <Calendar className="h-5 w-5 text-blue-400" />
                2. Rental Dates &amp; Delivery Method
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Rental Start Date *</label>
                  <input
                    type="date"
                    min={today}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStartDate(val);
                      if (endDate <= val) setEndDate(addDaysISO(val, Math.max(1, rentalDays || 1)));
                    }}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Berapa Hari (Number of Days) *</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={rentalDays || 1}
                    onChange={(e) => {
                      const days = Math.min(60, Math.max(1, Math.floor(Number(e.target.value) || 1)));
                      if (startDate) {
                        setEndDate(addDaysISO(startDate, days));
                      }
                    }}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm font-bold text-blue-300 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Return / End Date *</label>
                  <input
                    type="date"
                    min={startDate || today}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                1 day rental = e.g. pickup {startDate} → return {addDaysISO(startDate || today, 1)} (24 hours).
              </p>

              {dateInvalid && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Return date cannot be earlier than start date (and start date cannot be in the past).
                </p>
              )}

              <div className="mt-5">
                <label className="mb-2 block text-xs font-semibold text-slate-300">Delivery Method *</label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('delivery')}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      deliveryMethod === 'delivery'
                        ? 'border-blue-500 bg-blue-500/10 text-white'
                        : 'border-white/10 bg-[#0d1220] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Truck className="h-5 w-5 text-blue-400" />
                    <div>
                      <div className="text-sm font-bold">Delivery (Selangor / KL)</div>
                      <div className="text-xs text-slate-400">Fee confirmed via WhatsApp</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('self_pickup')}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      deliveryMethod === 'self_pickup'
                        ? 'border-rose-500 bg-rose-500/10 text-white'
                        : 'border-white/10 bg-[#0d1220] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <MapPin className="h-5 w-5 text-rose-400" />
                    <div>
                      <div className="text-sm font-bold">Self-Pickup</div>
                      <div className="text-xs text-slate-400">Bandar Mahkota Cheras</div>
                    </div>
                  </button>
                </div>
              </div>

              {hasEventSelected && (
                <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-300">
                    <PartyPopper className="h-4 w-4" />
                    Event Details
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">Event Date</label>
                      <input
                        type="date"
                        min={today}
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white outline-none focus:border-rose-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Event Type, Venue &amp; Details
                      </label>
                      <textarea
                        rows={2}
                        value={eventDetails}
                        onChange={(e) => setEventDetails(e.target.value)}
                        placeholder="e.g. Corporate family day, 80 guests, setup by 9 AM at Bangsar..."
                        className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Customer Information */}
            <div className="rounded-3xl border border-white/10 bg-[#0a0e19] p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-lg font-bold text-white">
                <User className="h-5 w-5 text-emerald-400" />
                3. Customer Information
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ahmad Daniel"
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Phone Number (WhatsApp) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0123456789"
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Email Address (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    State * <span className="text-rose-400">(Selangor &amp; KL ONLY)</span>
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value as ServiceState)}
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  >
                    {BUSINESS.allowedStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Area / City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Cheras / Bangsar / Shah Alam"
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Location / Delivery Address {deliveryMethod === 'delivery' ? '*' : '(Optional for Self-Pickup)'}
                  </label>
                  <input
                    type="text"
                    required={deliveryMethod === 'delivery'}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      deliveryMethod === 'delivery'
                        ? 'Full street address, condo / apartment name...'
                        : 'Optional notes for pickup time'
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Additional Notes</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred games, extra requests, delivery timing..."
                    className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Price Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-white/15 bg-gradient-to-b from-[#11172a] to-[#0a0e19] p-6 shadow-2xl">
              <h3 className="text-lg font-extrabold text-white">Booking Summary</h3>
              <p className="mt-1 text-xs text-slate-400">Itemised estimated charges (MYR)</p>

              <div className="mt-5 space-y-2 rounded-2xl border border-white/10 bg-black/30 p-4 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Rental Duration</span>
                  <span className="font-bold text-white">
                    {rentalDays > 0 ? `${rentalDays} ${rentalDays === 1 ? 'Day' : 'Days'}` : '-'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Method</span>
                  <span className="font-bold text-white">
                    {deliveryMethod === 'delivery' ? 'Delivery' : 'Self-Pickup'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Coverage Area</span>
                  <span className="font-bold text-blue-300">{state}</span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {lineItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-slate-400">
                    Select one or more products to see your price breakdown.
                  </div>
                ) : (
                  lineItems.map((item) => (
                    <div key={item.product.id} className="flex items-start justify-between gap-3 border-b border-white/5 pb-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">{item.product.product_name}</div>
                        <div className="text-xs text-slate-400">
                          {formatRM(item.unitPrice)} × {item.quantity}
                          {item.product.category === 'personal' ? ` × ${item.daysMultiplier}d` : ''}
                        </div>
                      </div>
                      <div className="shrink-0 text-sm font-bold text-white">{formatRM(item.itemTotal)}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
                <span className="text-sm font-semibold text-slate-300">Estimated Total</span>
                <span className="text-2xl font-black text-white">{formatRM(estimatedTotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                * Final price (incl. delivery fee if applicable) confirmed via WhatsApp. Booking is saved as{' '}
                <strong className="text-amber-300">Pending</strong>.
              </p>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-gradient mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Booking...
                  </>
                ) : (
                  'Submit & Continue to WhatsApp'
                )}
              </button>

              <p className="mt-3 text-center text-[11px] text-slate-400">
                Service strictly limited to {BUSINESS.coverageText}.
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
