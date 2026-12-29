import { useEffect, useState, useCallback } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  CalendarRange,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  LogOut,
  Printer,
  Receipt as ReceiptIcon,
  Shield,
} from 'lucide-react';
import { Navbar } from '../components/public/Navbar';
import { Footer } from '../components/public/Footer';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { formatDateMY, formatRM } from '../lib/format';
import {
  createInvoicePdf,
  createQuotationPdf,
  createReceiptPdf,
  downloadOrPrintPdf,
} from '../lib/pdfGenerator';
import type { Booking, Invoice, Quotation, Receipt } from '../types/database';

type TabKey = 'bookings' | 'quotations' | 'invoices' | 'receipts';

export function CustomerAccountPage() {
  const { user, loading: authLoading, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabKey>('bookings');
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    const [bRes, qRes, iRes, rRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, customer:customers(*), booking_items(*)')
        .order('created_at', { ascending: false }),
      supabase
        .from('quotations')
        .select('*, booking:bookings(*, customer:customers(*), booking_items(*))')
        .order('created_at', { ascending: false }),
      supabase
        .from('invoices')
        .select('*, booking:bookings(*, customer:customers(*), booking_items(*))')
        .order('created_at', { ascending: false }),
      supabase
        .from('receipts')
        .select('*, invoice:invoices(*, booking:bookings(*, customer:customers(*), booking_items(*)))')
        .order('created_at', { ascending: false }),
    ]);

    setBookings((bRes.data ?? []) as Booking[]);
    setQuotations((qRes.data ?? []) as Quotation[]);
    setInvoices((iRes.data ?? []) as Invoice[]);
    setReceipts((rRes.data ?? []) as Receipt[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) {
      void loadAccountData();
    }
  }, [user, loadAccountData]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07090f] text-slate-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" /> Memuatkan akaun...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) || user.email?.split('@')[0] || 'Pelanggan';

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#07090f] text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {/* Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#0d1220] p-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">Akaun Pelanggan</div>
            <h1 className="mt-1 text-2xl font-black text-white">{displayName}</h1>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              >
                <Shield className="h-3.5 w-3.5" /> Buka Admin Dashboard
              </Link>
            )}
            <Link
              to="/#booking"
              className="btn-primary-gradient rounded-xl px-4 py-2 text-xs font-bold text-white"
            >
              + Buat Tempahan Baru
            </Link>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Log Keluar
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'bookings', label: `Tempahan (${bookings.length})`, icon: CalendarRange },
            { id: 'quotations', label: `Quotation PDF (${quotations.length})`, icon: FileText },
            { id: 'invoices', label: `Invoice PDF (${invoices.length})`, icon: FileSpreadsheet },
            { id: 'receipts', label: `Receipt PDF (${receipts.length})`, icon: ReceiptIcon },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as TabKey)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                  tab === t.id
                    ? 'border-blue-500 bg-blue-600/20 text-white'
                    : 'border-white/10 bg-[#0d1220] text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#0d1220] p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" /> Memuatkan rekod anda...
            </div>
          ) : tab === 'bookings' ? (
            bookings.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Belum ada tempahan atas akaun ini. Buat tempahan semasa log masuk supaya ia terus dipaparkan di sini!
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => (
                  <div key={b.id} className="rounded-xl border border-white/10 bg-black/25 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-rose-300">{b.booking_reference}</div>
                      <div className="flex gap-2">
                        <StatusBadge status={b.booking_status} />
                        <StatusBadge status={b.payment_status} />
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-slate-300">
                      {formatDateMY(b.start_date)} – {formatDateMY(b.end_date)} ({b.rental_days} hari) •{' '}
                      {b.delivery_method === 'delivery' ? 'Delivery' : 'Self-Pickup'}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                      <span className="text-xs text-slate-400">
                        {(b.booking_items ?? []).map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}
                      </span>
                      <span className="font-black text-white">{formatRM(b.total_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'quotations' ? (
            quotations.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">
                Tiada Quotation PDF lagi. Admin akan menjana Quotation selepas menyemak tempahan anda.
              </p>
            ) : (
              <div className="space-y-3">
                {quotations.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                    <div>
                      <div className="font-bold text-blue-300">{q.quotation_number}</div>
                      <div className="text-xs text-slate-400">
                        Tarikh: {formatDateMY(q.quotation_date)} • Sah sehingga: {formatDateMY(q.valid_until)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mr-2 font-bold text-white">{formatRM(q.total)}</span>
                      <StatusBadge status={q.status} />
                      <button
                        onClick={() => downloadOrPrintPdf(createQuotationPdf(q), `${q.quotation_number}.pdf`, 'download')}
                        className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-2 text-blue-300 hover:bg-blue-500/20"
                        title="Download PDF"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => downloadOrPrintPdf(createQuotationPdf(q), `${q.quotation_number}.pdf`, 'print')}
                        className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
                        title="Print PDF"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'invoices' ? (
            invoices.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">
                Tiada Invoice PDF lagi. Admin akan mengeluarkan Invoice selepas tempahan disahkan.
              </p>
            ) : (
              <div className="space-y-3">
                {invoices.map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                    <div>
                      <div className="font-bold text-rose-300">{inv.invoice_number}</div>
                      <div className="text-xs text-slate-400">
                        Tarikh: {formatDateMY(inv.invoice_date)} • Dibayar: {formatRM(inv.amount_paid)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mr-2 font-bold text-white">{formatRM(inv.total)}</span>
                      <StatusBadge status={inv.payment_status} />
                      <button
                        onClick={() => downloadOrPrintPdf(createInvoicePdf(inv), `${inv.invoice_number}.pdf`, 'download')}
                        className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-2 text-blue-300 hover:bg-blue-500/20"
                        title="Download PDF"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => downloadOrPrintPdf(createInvoicePdf(inv), `${inv.invoice_number}.pdf`, 'print')}
                        className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
                        title="Print PDF"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : receipts.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Tiada Receipt PDF lagi. Receipt rasmi hanya dikeluarkan selepas bayaran sebenar direkodkan.
            </p>
          ) : (
            <div className="space-y-3">
              {receipts.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                  <div>
                    <div className="font-bold text-emerald-400">{r.receipt_number}</div>
                    <div className="text-xs text-slate-400">
                      Tarikh Bayaran: {formatDateMY(r.payment_date)} • Kaedah: {r.payment_method}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="mr-2 font-bold text-emerald-400">{formatRM(r.amount_paid)}</span>
                    <button
                      onClick={() => downloadOrPrintPdf(createReceiptPdf(r), `${r.receipt_number}.pdf`, 'download')}
                      className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-2 text-blue-300 hover:bg-blue-500/20"
                      title="Download PDF"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => downloadOrPrintPdf(createReceiptPdf(r), `${r.receipt_number}.pdf`, 'print')}
                      className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
                      title="Print PDF"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
