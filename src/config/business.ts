export const BUSINESS = {
  name: 'Pablodollah Rental Services',
  shortName: 'Pablodollah Rental Services',
  tagline: 'PLAY MORE, PAY LESS.',
  location: 'Bandar Mahkota Cheras, Selangor',
  coverageText: 'Selangor & Kuala Lumpur ONLY',
  allowedStates: ['Selangor', 'Kuala Lumpur'] as const,
  whatsappDisplay: '01165252900',
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER || '601165252900').replace(/\D/g, ''),
  whatsappUrl: 'https://wa.me/601165252900',
  tiktokHandle: '@pablodollahrentalservices',
  tiktokUrl: 'https://www.tiktok.com/@pablodollahrentalservices',
  instagramHandle: '@pablodollahrentalservices',
  instagramUrl: 'https://www.instagram.com/pablodollahrentalservices',
  operatingHours: 'Daily, 9:00 AM – 10:00 PM',
  terms: [
    'Service coverage is strictly limited to Selangor and Kuala Lumpur only.',
    'A refundable security deposit may be required upon delivery or self-pickup.',
    'Valid Malaysian IC verification is required for all new rental bookings.',
    'Bookings are only confirmed after availability check and deposit/payment arrangement via WhatsApp.',
    'Renter is responsible for the safety and proper care of all consoles, controllers, monitors, cables, and projectors.',
    'Late returns may incur additional daily rental charges based on the standard product rate.',
  ],
} as const;

export interface WhatsAppBookingData {
  bookingReference: string;
  customerName: string;
  phone: string;
  location: string;
  items: { product_name: string; quantity: number; category: string; item_total: number }[];
  startDate: string;
  endDate: string;
  rentalDays: number;
  deliveryMethod: 'delivery' | 'self_pickup';
  totalAmount: number;
  notes?: string;
}

export function buildBookingWhatsAppUrl(data: WhatsAppBookingData): string {
  const productLines = data.items
    .map(
      (i) =>
        `- ${i.product_name} x${i.quantity} (RM${Number(i.item_total).toFixed(2)})`
    )
    .join('\n');

  const deliveryLabel = data.deliveryMethod === 'delivery' ? 'DELIVERY' : 'SELF PICKUP';
  const message = `Hello Pablodollah Rental Game!

I would like to make a rental inquiry.

Booking Reference: ${data.bookingReference}
Name: ${data.customerName}
Phone: ${data.phone}
Location: ${data.location}

Selected Products:
${productLines}

Rental Date: ${data.startDate}
Return Date: ${data.endDate}
Rental Duration: ${data.rentalDays} ${data.rentalDays === 1 ? 'Day' : 'Days'}

Delivery Method: ${deliveryLabel}

Estimated Total: RM${Number(data.totalAmount).toFixed(2)}

Additional Notes:
${data.notes?.trim() || 'None'}

Please confirm availability and rental arrangements.

Thank you.`;

  return `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildDocumentWhatsAppUrl(
  phone: string,
  docType: 'Quotation' | 'Invoice' | 'Receipt',
  docNumber: string,
  customerName: string,
  totalAmount: number,
  extraNote?: string
): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('60')
    ? digits
    : digits.startsWith('0')
      ? `60${digits.slice(1)}`
      : digits;

  const message = `Hello ${customerName}!

Here are your ${docType} details from ${BUSINESS.name} (${BUSINESS.tagline}):

${docType} No.: ${docNumber}
Amount: RM${totalAmount.toFixed(2)}
${extraNote ? `\n${extraNote}\n` : ''}
Thank you for choosing ${BUSINESS.name}!
Need help? Reply directly to this message.`;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function getFallbackProductImage(slug: string, category: string): string {
  if (slug.includes('switch')) return '/images/nintendo-switch-oled.jpg';
  if (slug.includes('ps5') || slug.includes('playstation-5')) return '/images/playstation-5.jpg';
  if (slug.includes('ps4') || slug.includes('playbox')) return '/images/playbox-ps4.jpg';
  if (slug.includes('projector') || category === 'addon') return '/images/hd-projector.jpg';
  return '/images/playstation-5.jpg';
}
