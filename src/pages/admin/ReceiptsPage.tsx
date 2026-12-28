import { useEffect, useState, useCallback } from 'react';
import { Download, Loader2, MessageCircle, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateMY, formatRM } from '../../lib/format';
import { buildDocumentWhatsAppUrl } from '../../config/business';
import { createReceiptPdf, downloadOrPrintPdf } from '../../lib/pdfGenerator';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { Receipt } from '../../types/database';

export function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('receipts')
      .select('*, invoice:invoices(*, booking:bookings(*, customer:customers(*), booking_items(*)))')
      .order('created_at', { ascending: false });
    setReceipts((data ?? []) as Receipt[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePdf = (r: Receipt, mode: 'download' | 'print') => {
    const doc = createReceiptPdf(r);
    downloadOrPrintPdf(doc, `${r.receipt_number}.pdf`, mode);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Official Receipts</h1>
        <p className="text-sm text-slate-400">
          Every receipt corresponds to an actual recorded payment made from the Invoices section.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
            Loading receipts...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-white/10 bg-black/25 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Receipt No.</th>
                  <th className="px-4 py-3">Invoice Ref</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Payment Date</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount Paid</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {receipts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                      No payment receipts issued yet. Record a payment under Invoices to issue a receipt.
                    </td>
                  </tr>
                ) : (
                  receipts.map((r) => {
                    const inv = r.invoice;
                    const cust = inv?.booking?.customer;
                    const remaining = Math.max(0, Number(inv?.total ?? 0) - Number(inv?.amount_paid ?? r.amount_paid));
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-bold text-emerald-400">{r.receipt_number}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{inv?.invoice_number || '-'}</div>
                          {inv?.payment_status && <StatusBadge status={inv.payment_status} className="mt-1" />}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-white">{cust?.full_name || '-'}</div>
                          <div className="text-xs text-slate-400">{cust?.phone || '-'}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">{formatDateMY(r.payment_date)}</td>
                        <td className="px-4 py-3 text-xs text-slate-300">
                          <div>{r.payment_method}</div>
                          {r.payment_reference && <div className="text-[11px] text-slate-500">{r.payment_reference}</div>}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-400">{formatRM(r.amount_paid)}</td>
                        <td className="px-4 py-3 font-semibold text-amber-300">{formatRM(remaining)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button onClick={() => handlePdf(r, 'download')} className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-1.5 text-blue-300 hover:bg-blue-500/20" title="Download PDF">
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handlePdf(r, 'print')} className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white" title="Print PDF">
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            {cust?.phone && (
                              <a
                                href={buildDocumentWhatsAppUrl(
                                  cust.phone,
                                  'Receipt',
                                  r.receipt_number,
                                  cust.full_name,
                                  Number(r.amount_paid),
                                  `Invoice Ref: ${inv?.invoice_number || '-'}\nPayment Method: ${r.payment_method}\nRemaining Balance: ${formatRM(remaining)}`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-300 hover:bg-emerald-500/20"
                                title="Share via WhatsApp"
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
    </div>
  );
}
