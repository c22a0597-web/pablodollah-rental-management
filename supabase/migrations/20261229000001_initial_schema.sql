-- Pablodollah Rental Game - Initial Database Schema
-- Enables strict RLS, RBAC (super_admin, staff), audit logging, and automatic payment reconciliation.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create or replace function public.normalize_my_phone(raw_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  digits text;
begin
  digits := regexp_replace(coalesce(raw_phone, ''), '\D', '', 'g');
  if digits = '' then
    return '';
  end if;
  if left(digits, 2) = '60' then
    return digits;
  elsif left(digits, 1) = '0' then
    return '60' || substring(digits from 2);
  else
    return digits;
  end if;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create sequence if not exists public.quotation_seq start 1;
create sequence if not exists public.invoice_seq start 1;
create sequence if not exists public.receipt_seq start 1;

create or replace function public.next_document_number(prefix text, seq_name text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  next_val bigint;
begin
  execute format('select nextval(%L)', seq_name) into next_val;
  return prefix || '-' || to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY') || '-' || lpad(next_val::text, 4, '0');
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role text not null default 'staff' check (role in ('super_admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('super_admin', 'staff')
  );
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role = 'super_admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_super_admin() from public, anon;
grant execute on function private.is_admin() to authenticated, service_role;
grant execute on function private.is_super_admin() to authenticated, service_role;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) >= 2),
  phone text not null check (length(trim(phone)) >= 8),
  phone_normalized text generated always as (public.normalize_my_phone(phone)) stored,
  email text,
  address text not null default '',
  city text not null default '',
  state text not null check (state in ('Selangor', 'Kuala Lumpur')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists customers_phone_normalized_uidx
  on public.customers (phone_normalized)
  where phone_normalized <> '';
create index if not exists customers_name_idx on public.customers using gin (to_tsvector('simple', full_name));
create index if not exists customers_created_at_idx on public.customers (created_at desc);

create trigger customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  product_name text not null,
  category text not null check (category in ('personal', 'event', 'addon')),
  description text not null default '',
  features text[] not null default '{}',
  daily_price numeric(10,2) not null default 0 check (daily_price >= 0),
  event_price numeric(10,2) not null default 0 check (event_price >= 0),
  stock_quantity integer not null default 1 check (stock_quantity >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_active_idx on public.products (category, is_active, sort_order);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  booking_type text not null check (booking_type in ('personal', 'event', 'mixed')),
  start_date date not null,
  end_date date not null,
  rental_days integer not null check (rental_days >= 1),
  event_date date,
  event_details text,
  delivery_method text not null check (delivery_method in ('delivery', 'self_pickup')),
  address text not null default '',
  city text not null default '',
  state text not null check (state in ('Selangor', 'Kuala Lumpur')),
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total_amount numeric(10,2) not null default 0 check (total_amount >= 0),
  booking_status text not null default 'Pending' check (booking_status in ('Pending', 'Confirmed', 'Completed', 'Cancelled')),
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Deposit Paid', 'Partially Paid', 'Fully Paid')),
  notes text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_valid_dates check (end_date >= start_date)
);

create index if not exists bookings_customer_id_idx on public.bookings (customer_id);
create index if not exists bookings_status_idx on public.bookings (booking_status);
create index if not exists bookings_payment_status_idx on public.bookings (payment_status);
create index if not exists bookings_start_date_idx on public.bookings (start_date desc);
create index if not exists bookings_created_at_idx on public.bookings (created_at desc);

create trigger bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  category text not null check (category in ('personal', 'event', 'addon')),
  quantity integer not null check (quantity >= 1),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  item_total numeric(10,2) not null check (item_total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists booking_items_booking_id_idx on public.booking_items (booking_id);
create index if not exists booking_items_product_id_idx on public.booking_items (product_id);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_number text not null unique default public.next_document_number('QT', 'public.quotation_seq'),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  quotation_date date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,
  valid_until date not null,
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null default 0 check (total >= 0),
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Accepted', 'Expired', 'Rejected')),
  terms text,
  notes text,
  pdf_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotations_valid_dates check (valid_until >= quotation_date)
);

create index if not exists quotations_booking_id_idx on public.quotations (booking_id);
create index if not exists quotations_date_idx on public.quotations (quotation_date desc);

create trigger quotations_updated_at
  before update on public.quotations
  for each row execute function public.set_updated_at();

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default public.next_document_number('INV', 'public.invoice_seq'),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  invoice_date date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,
  due_date date,
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null default 0 check (total >= 0),
  amount_paid numeric(10,2) not null default 0 check (amount_paid >= 0),
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Deposit Paid', 'Partially Paid', 'Fully Paid')),
  notes text,
  pdf_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_booking_id_idx on public.invoices (booking_id);
create index if not exists invoices_date_idx on public.invoices (invoice_date desc);
create index if not exists invoices_payment_status_idx on public.invoices (payment_status);

create trigger invoices_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique default public.next_document_number('RCP', 'public.receipt_seq'),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  payment_date date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,
  payment_method text not null check (payment_method in ('Cash', 'Bank Transfer', 'DuitNow QR', 'Online Banking (FPX)', 'Card', 'Other')),
  amount_paid numeric(10,2) not null check (amount_paid > 0),
  payment_reference text,
  notes text,
  pdf_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists receipts_invoice_id_idx on public.receipts (invoice_id);
create index if not exists receipts_payment_date_idx on public.receipts (payment_date desc);

create or replace function public.reconcile_invoice_payment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_invoice_id uuid;
  total_received numeric(10,2);
  inv_total numeric(10,2);
  target_booking_id uuid;
  new_status text;
  receipt_count integer;
begin
  target_invoice_id := coalesce(new.invoice_id, old.invoice_id);

  select coalesce(sum(r.amount_paid), 0), count(*)
    into total_received, receipt_count
  from public.receipts r
  where r.invoice_id = target_invoice_id;

  select i.total, i.booking_id
    into inv_total, target_booking_id
  from public.invoices i
  where i.id = target_invoice_id;

  if total_received <= 0 then
    new_status := 'Unpaid';
  elsif total_received >= inv_total then
    new_status := 'Fully Paid';
  elsif receipt_count = 1 and total_received < inv_total then
    new_status := 'Deposit Paid';
  else
    new_status := 'Partially Paid';
  end if;

  update public.invoices
    set amount_paid = total_received,
        payment_status = new_status
  where id = target_invoice_id;

  if target_booking_id is not null then
    update public.bookings
      set payment_status = new_status
    where id = target_booking_id;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger receipts_reconcile_payment
  after insert or update or delete on public.receipts
  for each row execute function public.reconcile_invoice_payment();

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  action text not null,
  entity_type text,
  entity_id text,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_action_idx on public.activity_logs (action);

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.quotations enable row level security;
alter table public.invoices enable row level security;
alter table public.receipts enable row level security;
alter table public.activity_logs enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.customers, public.products, public.bookings, public.booking_items, public.quotations, public.invoices, public.receipts, public.activity_logs to authenticated;
grant usage, select on sequence public.quotation_seq, public.invoice_seq, public.receipt_seq to authenticated, service_role;

create policy "Admins can view profiles" on public.profiles for select to authenticated using (private.is_admin() or id = (select auth.uid()));
create policy "Super admins can insert profiles" on public.profiles for insert to authenticated with check (private.is_super_admin());
create policy "Super admins can update profiles" on public.profiles for update to authenticated using (private.is_super_admin()) with check (private.is_super_admin());
create policy "Super admins can delete profiles" on public.profiles for delete to authenticated using (private.is_super_admin());

create policy "Public can view active products" on public.products for select to anon using (is_active = true);
create policy "Admins can view all products" on public.products for select to authenticated using (is_active = true or private.is_admin());
create policy "Admins can insert products" on public.products for insert to authenticated with check (private.is_admin());
create policy "Admins can update products" on public.products for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete products" on public.products for delete to authenticated using (private.is_super_admin());

create policy "Admins can view customers" on public.customers for select to authenticated using (private.is_admin());
create policy "Admins can insert customers" on public.customers for insert to authenticated with check (private.is_admin());
create policy "Admins can update customers" on public.customers for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete customers" on public.customers for delete to authenticated using (private.is_super_admin());

create policy "Admins can view bookings" on public.bookings for select to authenticated using (private.is_admin());
create policy "Admins can insert bookings" on public.bookings for insert to authenticated with check (private.is_admin());
create policy "Admins can update bookings" on public.bookings for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete bookings" on public.bookings for delete to authenticated using (private.is_super_admin());

create policy "Admins can view booking_items" on public.booking_items for select to authenticated using (private.is_admin());
create policy "Admins can insert booking_items" on public.booking_items for insert to authenticated with check (private.is_admin());
create policy "Admins can update booking_items" on public.booking_items for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete booking_items" on public.booking_items for delete to authenticated using (private.is_super_admin());

create policy "Admins can view quotations" on public.quotations for select to authenticated using (private.is_admin());
create policy "Admins can insert quotations" on public.quotations for insert to authenticated with check (private.is_admin());
create policy "Admins can update quotations" on public.quotations for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete quotations" on public.quotations for delete to authenticated using (private.is_super_admin());

create policy "Admins can view invoices" on public.invoices for select to authenticated using (private.is_admin());
create policy "Admins can insert invoices" on public.invoices for insert to authenticated with check (private.is_admin());
create policy "Admins can update invoices" on public.invoices for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete invoices" on public.invoices for delete to authenticated using (private.is_super_admin());

create policy "Admins can view receipts" on public.receipts for select to authenticated using (private.is_admin());
create policy "Admins can insert receipts" on public.receipts for insert to authenticated with check (private.is_admin());
create policy "Admins can update receipts" on public.receipts for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete receipts" on public.receipts for delete to authenticated using (private.is_super_admin());

create policy "Admins can view activity_logs" on public.activity_logs for select to authenticated using (private.is_admin());
create policy "Admins can insert activity_logs" on public.activity_logs for insert to authenticated with check (private.is_admin());

insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('documents', 'documents', false) on conflict (id) do nothing;

create policy "Public can view product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Admins can upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and private.is_admin());
create policy "Admins can update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and private.is_admin()) with check (bucket_id = 'product-images' and private.is_admin());
create policy "Admins can delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and private.is_admin());

create policy "Admins can read documents" on storage.objects for select to authenticated using (bucket_id = 'documents' and private.is_admin());
create policy "Admins can upload documents" on storage.objects for insert to authenticated with check (bucket_id = 'documents' and private.is_admin());
create policy "Admins can update documents" on storage.objects for update to authenticated using (bucket_id = 'documents' and private.is_admin()) with check (bucket_id = 'documents' and private.is_admin());
create policy "Admins can delete documents" on storage.objects for delete to authenticated using (bucket_id = 'documents' and private.is_admin());
