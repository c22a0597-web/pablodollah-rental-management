export type UserRole = 'super_admin' | 'staff';
export type ProductCategory = 'personal' | 'event' | 'addon';
export type BookingType = 'personal' | 'event' | 'mixed';
export type DeliveryMethod = 'delivery' | 'self_pickup';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Deposit Paid' | 'Partially Paid' | 'Fully Paid';
export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Expired' | 'Rejected';
export type PaymentMethod =
  | 'Cash'
  | 'Bank Transfer'
  | 'DuitNow QR'
  | 'Online Banking (FPX)'
  | 'Card'
  | 'Other';
export type ServiceState = 'Selangor' | 'Kuala Lumpur';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  phone_normalized: string;
  email: string | null;
  address: string;
  city: string;
  state: ServiceState;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  slug: string;
  product_name: string;
  category: ProductCategory;
  description: string;
  features: string[];
  daily_price: number;
  event_price: number;
  stock_quantity: number;
  sort_order: number;
  is_active: boolean;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  product_id: string;
  product_name: string;
  category: ProductCategory;
  quantity: number;
  unit_price: number;
  item_total: number;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_reference: string;
  customer_id: string;
  booking_type: BookingType;
  start_date: string;
  end_date: string;
  rental_days: number;
  event_date: string | null;
  event_details: string | null;
  delivery_method: DeliveryMethod;
  address: string;
  city: string;
  state: ServiceState;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total_amount: number;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  notes: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  customer?: Customer;
  booking_items?: BookingItem[];
}

export interface Quotation {
  id: string;
  quotation_number: string;
  booking_id: string;
  quotation_date: string;
  valid_until: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  status: QuotationStatus;
  terms: string | null;
  notes: string | null;
  pdf_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  booking?: Booking;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  booking_id: string;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  amount_paid: number;
  payment_status: PaymentStatus;
  notes: string | null;
  pdf_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  booking?: Booking;
}

export interface Receipt {
  id: string;
  receipt_number: string;
  invoice_id: string;
  payment_date: string;
  payment_method: PaymentMethod;
  amount_paid: number;
  payment_reference: string | null;
  notes: string | null;
  pdf_url: string | null;
  created_by: string | null;
  created_at: string;
  invoice?: Invoice;
}

export interface ActivityLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  description: string;
  created_at: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image_url: string | null;
  author_name: string;
  category: string;
  is_published: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
}
