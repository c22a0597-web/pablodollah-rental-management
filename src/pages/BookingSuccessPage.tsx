import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import { formatDateMY, formatRM } from '../lib/format';
import { BUSINESS } from '../config/business';
import { Logo } from '../components/common/Logo';

interface BookingSuccessState {
  bookingReference: string;
  customerName: string;
  phone: string;
  location: string;
  startDate: string;
  endDate: string;
  rentalDays: number;
  deliveryMethod: 'delivery' | 'self_pickup';
  totalAmount: number;
  items: { product_name: string; quantity: number; item_total: number }[];
  whatsappUrl: string;
}

export function BookingSuccessPage() {
  const location = useLocation();
  const state = location.state as BookingSuccessState | null;
  const [copied, setCopied] = useState(false);

  // Automatically open WhatsApp after booking is saved to Supabase
  useEffect(() => {
    if (!state?.whatsappUrl) return;
    const timer = setTimeout(() => {
      window.open(state.whatsappUrl, '_blank', 'noopener,noreferrer');
    }, 1200);
    return () => clearTimeout(timer);
  }, [state]);

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07090f] px-4 text-center text-white">
        <Logo />
        <h1 className="mt-6 text-2xl font-bold">No booking summary found</h1>
        <p className="mt-2 text-sm text-slate-400">Submit a booking inquiry from our homepage to receive a booking reference.</p>
        <Link to="/" className="btn-primary-gradient mt-6 rounded-xl px-6 py-3 text-sm font-bold text-white">
          Return to Homepage
        </Link>
      </div>
    );
  }

  const copyRef = async () => {
    await navigator.clipboard.writeText(state.bookingReference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#07090f] px-4 py-12 text-white">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex justify-center">
          <Link to="/">
            <Logo />
          </Link>
        </div>

        <div className="overflow-hidden rounded-3xl border border-emerald-500/30 bg-[#0c111e] p-6 shadow-2xl sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-5 text-2xl font-black sm:text-3xl">Booking Inquiry Saved!</h1>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Your inquiry is securely saved as <strong className="text-amber-300">Pending</strong>. Opening WhatsApp so our team can confirm availability and arrangements.
            </p>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/40 px-5 py-3">
              <div className="text-left">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Booking Reference</div>
                <div className="text-xl font-black tracking-wider text-rose-400">{state.bookingReference}</div>
              </div>
              <button
                onClick={copyRef}
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
                title="Copy booking reference"
              >
                <Copy className="h-4 w-4" />
              </button>
              {copied && <span className="text-xs text-emerald-400">Copied!</span>}
            </div>
          </div>

          <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-black/30 p-5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Name</span>
              <span className="font-semibold text-white">{state.customerName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Phone</span>
              <span className="font-semibold text-white">{state.phone}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Rental Period</span>
              <span className="font-semibold text-white">
                {formatDateMY(state.startDate)} – {formatDateMY(state.endDate)} ({state.rentalDays}d)
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Delivery Method</span>
              <span className="font-semibold text-white">
                {state.deliveryMethod === 'delivery' ? 'Delivery' : 'Self-Pickup'}
              </span>
            </div>
            <div className="border-t border-white/10 pt-3">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Selected Items</div>
              {state.items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-1 text-slate-200">
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>
                  <span className="font-semibold">{formatRM(item.item_total)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-base">
              <span className="font-bold text-slate-200">Estimated Total</span>
              <span className="font-black text-emerald-400">{formatRM(state.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <a
              href={state.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-5 w-5" />
              Open WhatsApp Now ({BUSINESS.whatsappDisplay})
            </a>
            <Link
              to="/"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
