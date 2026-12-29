-- Allow public customers to sign up & sign in to view ONLY their own bookings, quotations, invoices & receipts.
alter table public.customers
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists customers_user_id_idx on public.customers (user_id);

create or replace function private.my_customer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.customers c where c.user_id = (select auth.uid());
$$;

revoke all on function private.my_customer_ids() from public, anon;
grant execute on function private.my_customer_ids() to authenticated, service_role;

create policy "Customers can view own record" on public.customers for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers can insert own record" on public.customers for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Customers can update own record" on public.customers for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Customers can view own bookings" on public.bookings for select to authenticated using (customer_id in (select private.my_customer_ids()));
create policy "Customers can view own booking_items" on public.booking_items for select to authenticated using (booking_id in (select b.id from public.bookings b where b.customer_id in (select private.my_customer_ids())));
create policy "Customers can view own quotations" on public.quotations for select to authenticated using (booking_id in (select b.id from public.bookings b where b.customer_id in (select private.my_customer_ids())));
create policy "Customers can view own invoices" on public.invoices for select to authenticated using (booking_id in (select b.id from public.bookings b where b.customer_id in (select private.my_customer_ids())));
create policy "Customers can view own receipts" on public.receipts for select to authenticated using (invoice_id in (select i.id from public.invoices i join public.bookings b on b.id = i.booking_id where b.customer_id in (select private.my_customer_ids())));
