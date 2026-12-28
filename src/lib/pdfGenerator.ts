import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BUSINESS } from '../config/business';
import type { Booking, Invoice, Quotation, Receipt } from '../types/database';
import { formatDateMY, formatRM } from './format';

function drawBrandHeader(doc: jsPDF, title: string, docNumber: string, dateLabel: string, dateVal: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark obsidian header band
  doc.setFillColor(10, 13, 20);
  doc.rect(0, 0, pageWidth, 40, 'F');

  // Red/Blue accent stripe
  doc.setFillColor(225, 29, 72);
  doc.rect(0, 40, pageWidth / 2, 2.5, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(pageWidth / 2, 40, pageWidth / 2, 2.5, 'F');

  // Brand name & tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(BUSINESS.name.toUpperCase(), 14, 17);

  doc.setTextColor(225, 29, 72);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(BUSINESS.tagline, 14, 24);

  doc.setTextColor(190, 200, 215);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${BUSINESS.location}  |  WhatsApp: ${BUSINESS.whatsappDisplay}`, 14, 31);
  doc.text(`IG / TikTok: ${BUSINESS.instagramHandle}  |  ${BUSINESS.coverageText}`, 14, 36);

  // Document type badge on right
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title.toUpperCase(), pageWidth - 14, 18, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(96, 165, 250);
  doc.text(docNumber, pageWidth - 14, 26, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 210, 225);
  doc.text(`${dateLabel}: ${dateVal}`, pageWidth - 14, 33, { align: 'right' });
}

function drawFooter(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 232, 240);
  doc.line(14, pageHeight - 18, pageWidth - 14, pageHeight - 18);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${BUSINESS.name} — ${BUSINESS.tagline} | ${BUSINESS.location} | WhatsApp: ${BUSINESS.whatsappDisplay}`,
    pageWidth / 2,
    pageHeight - 12,
    { align: 'center' }
  );
  doc.text('This is a computer-generated document.', pageWidth / 2, pageHeight - 7, { align: 'center' });
}

function buildItemsTable(doc: jsPDF, booking: Booking | undefined, startY: number): number {
  const items = booking?.booking_items ?? [];
  const rows = items.map((item, idx) => [
    String(idx + 1),
    item.product_name,
    item.category === 'event' ? 'Event Package' : item.category === 'addon' ? 'Add-On' : 'Personal Rental',
    String(item.quantity),
    item.category === 'personal' && booking ? `${booking.rental_days} day(s)` : 'Per event/unit',
    formatRM(item.unit_price),
    formatRM(item.item_total),
  ]);

  autoTable(doc, {
    startY,
    head: [['#', 'Product / Package', 'Type', 'Qty', 'Duration', 'Unit Price', 'Amount']],
    body: rows.length > 0 ? rows : [['-', 'No items recorded', '-', '-', '-', '-', '-']],
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      3: { cellWidth: 12, halign: 'center' },
      4: { cellWidth: 24, halign: 'center' },
      5: { cellWidth: 25, halign: 'right' },
      6: { cellWidth: 26, halign: 'right' },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (doc as any).lastAutoTable?.finalY ?? startY + 30;
}

function drawTotalsBlock(
  doc: jsPDF,
  startY: number,
  subtotal: number,
  deliveryFee: number,
  discount: number,
  total: number,
  extraRows: [string, string][] = []
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const labelX = pageWidth - 78;
  const valX = pageWidth - 14;
  let y = startY + 8;

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  doc.text('Subtotal:', labelX, y);
  doc.text(formatRM(subtotal), valX, y, { align: 'right' });
  y += 6;

  if (deliveryFee > 0) {
    doc.text('Delivery Fee:', labelX, y);
    doc.text(formatRM(deliveryFee), valX, y, { align: 'right' });
    y += 6;
  }

  if (discount > 0) {
    doc.text('Discount:', labelX, y);
    doc.setTextColor(225, 29, 72);
    doc.text(`- ${formatRM(discount)}`, valX, y, { align: 'right' });
    doc.setTextColor(71, 85, 105);
    y += 6;
  }

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(labelX - 4, y - 4, valX - labelX + 8, 10, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTAL', labelX, y + 2.5);
  doc.text(formatRM(total), valX, y + 2.5, { align: 'right' });
  y += 12;

  for (const [label, value] of extraRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(label, labelX, y);
    doc.text(value, valX, y, { align: 'right' });
    y += 6;
  }

  return y;
}

export function createQuotationPdf(quotation: Quotation): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const booking = quotation.booking;
  const customer = booking?.customer;

  drawBrandHeader(doc, 'Quotation', quotation.quotation_number, 'Date', formatDateMY(quotation.quotation_date));

  // Info boxes
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('PREPARED FOR', 14, 53);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(customer?.full_name || 'Customer', 14, 59);
  doc.text(`Phone: ${customer?.phone || '-'}`, 14, 64);
  if (customer?.email) doc.text(`Email: ${customer.email}`, 14, 69);
  doc.text(
    `Location: ${[booking?.address, booking?.city, booking?.state].filter(Boolean).join(', ') || '-'}`,
    14,
    customer?.email ? 74 : 69,
    { maxWidth: 95 }
  );

  doc.setFont('helvetica', 'bold');
  doc.text('QUOTATION DETAILS', 120, 53);
  doc.setFont('helvetica', 'normal');
  doc.text(`Booking Ref: ${booking?.booking_reference || '-'}`, 120, 59);
  doc.text(`Valid Until: ${formatDateMY(quotation.valid_until)}`, 120, 64);
  doc.text(`Rental Dates: ${formatDateMY(booking?.start_date)} – ${formatDateMY(booking?.end_date)}`, 120, 69);
  doc.text(`Duration: ${booking?.rental_days ?? 1} Day(s)  |  Status: ${quotation.status}`, 120, 74);

  const tableEndY = buildItemsTable(doc, booking, 88);
  const totalsEndY = drawTotalsBlock(
    doc,
    tableEndY,
    Number(quotation.subtotal),
    Number(quotation.delivery_fee),
    Number(quotation.discount),
    Number(quotation.total)
  );

  // Terms & Conditions
  let termsY = Math.max(totalsEndY + 8, tableEndY + 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TERMS & CONDITIONS', 14, termsY);
  termsY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const termsLines = (quotation.terms || BUSINESS.terms.join('\n')).split('\n').filter(Boolean);
  for (const line of termsLines) {
    doc.text(`• ${line.replace(/^[•\-*]\s*/, '')}`, 14, termsY, { maxWidth: 180 });
    termsY += 5;
  }

  if (quotation.notes) {
    termsY += 3;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('NOTES:', 14, termsY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(quotation.notes, 14, termsY + 5, { maxWidth: 180 });
  }

  drawFooter(doc);
  return doc;
}

export function createInvoicePdf(invoice: Invoice): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const booking = invoice.booking;
  const customer = booking?.customer;

  drawBrandHeader(doc, 'Invoice', invoice.invoice_number, 'Invoice Date', formatDateMY(invoice.invoice_date));

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('BILL TO', 14, 53);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(customer?.full_name || 'Customer', 14, 59);
  doc.text(`Phone: ${customer?.phone || '-'}`, 14, 64);
  if (customer?.email) doc.text(`Email: ${customer.email}`, 14, 69);
  doc.text(
    `Address: ${[booking?.address, booking?.city, booking?.state].filter(Boolean).join(', ') || '-'}`,
    14,
    customer?.email ? 74 : 69,
    { maxWidth: 95 }
  );

  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE SUMMARY', 120, 53);
  doc.setFont('helvetica', 'normal');
  doc.text(`Booking Ref: ${booking?.booking_reference || '-'}`, 120, 59);
  doc.text(`Rental Dates: ${formatDateMY(booking?.start_date)} – ${formatDateMY(booking?.end_date)}`, 120, 64);
  doc.text(`Duration: ${booking?.rental_days ?? 1} Day(s)`, 120, 69);
  doc.setFont('helvetica', 'bold');
  const statusColor =
    invoice.payment_status === 'Fully Paid'
      ? [22, 163, 74]
      : invoice.payment_status === 'Unpaid'
        ? [225, 29, 72]
        : [37, 99, 235];
  doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  doc.text(`Payment Status: ${invoice.payment_status.toUpperCase()}`, 120, 74);

  const tableEndY = buildItemsTable(doc, booking, 88);
  const balance = Math.max(0, Number(invoice.total) - Number(invoice.amount_paid));
  const totalsEndY = drawTotalsBlock(
    doc,
    tableEndY,
    Number(invoice.subtotal),
    Number(invoice.delivery_fee),
    Number(invoice.discount),
    Number(invoice.total),
    [
      ['Amount Paid:', formatRM(invoice.amount_paid)],
      ['Balance Due:', formatRM(balance)],
    ]
  );

  let noteY = Math.max(totalsEndY + 8, tableEndY + 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT INSTRUCTIONS', 14, noteY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Please contact us via WhatsApp (${BUSINESS.whatsappDisplay}) for DuitNow QR / Bank Transfer details and send your payment proof referencing ${invoice.invoice_number}.`,
    14,
    noteY + 5,
    { maxWidth: 180 }
  );

  if (invoice.notes) {
    doc.text(`Notes: ${invoice.notes}`, 14, noteY + 15, { maxWidth: 180 });
  }

  drawFooter(doc);
  return doc;
}

export function createReceiptPdf(receipt: Receipt): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const invoice = receipt.invoice;
  const booking = invoice?.booking;
  const customer = booking?.customer;
  const remaining = Math.max(0, Number(invoice?.total ?? 0) - Number(invoice?.amount_paid ?? receipt.amount_paid));

  drawBrandHeader(doc, 'Official Receipt', receipt.receipt_number, 'Payment Date', formatDateMY(receipt.payment_date));

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('RECEIVED FROM', 14, 54);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(customer?.full_name || 'Customer', 14, 60);
  doc.text(`Phone: ${customer?.phone || '-'}`, 14, 66);
  if (customer?.email) doc.text(`Email: ${customer.email}`, 14, 72);

  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT DETAILS', 120, 54);
  doc.setFont('helvetica', 'normal');
  doc.text(`Invoice Ref: ${invoice?.invoice_number || '-'}`, 120, 60);
  doc.text(`Booking Ref: ${booking?.booking_reference || '-'}`, 120, 66);
  doc.text(`Method: ${receipt.payment_method}`, 120, 72);
  if (receipt.payment_reference) {
    doc.text(`Ref No.: ${receipt.payment_reference}`, 120, 78);
  }

  // Highlighted payment confirmation box
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(34, 197, 94);
  doc.roundedRect(14, 88, 182, 26, 2, 2, 'FD');
  doc.setTextColor(22, 101, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('AMOUNT RECEIVED', 22, 97);
  doc.setFontSize(22);
  doc.text(formatRM(receipt.amount_paid), 22, 108);

  doc.setFontSize(10);
  doc.text('INVOICE STATUS', 188, 97, { align: 'right' });
  doc.setFontSize(12);
  doc.text((invoice?.payment_status || 'Paid').toUpperCase(), 188, 106, { align: 'right' });

  // Breakdown table
  autoTable(doc, {
    startY: 124,
    head: [['Description', 'Amount']],
    body: [
      ['Invoice Total Amount', formatRM(invoice?.total ?? 0)],
      ['This Payment (' + receipt.payment_method + ')', formatRM(receipt.amount_paid)],
      ['Total Paid to Date', formatRM(invoice?.amount_paid ?? receipt.amount_paid)],
      ['Remaining Balance', formatRM(remaining)],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9.5 },
    styles: { fontSize: 9.5, cellPadding: 4 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const afterTableY = (doc as any).lastAutoTable?.finalY ?? 170;

  if (receipt.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('NOTES:', 14, afterTableY + 12);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(receipt.notes, 14, afterTableY + 18, { maxWidth: 180 });
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Thank you for your payment! — ${BUSINESS.name}`, 105, afterTableY + 34, { align: 'center' });

  drawFooter(doc);
  return doc;
}

export function downloadOrPrintPdf(doc: jsPDF, filename: string, mode: 'download' | 'print') {
  if (mode === 'download') {
    doc.save(filename);
  } else {
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  }
}
