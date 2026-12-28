create index if not exists activity_logs_user_id_idx on public.activity_logs (user_id);
create index if not exists invoices_created_by_idx on public.invoices (created_by);
create index if not exists quotations_created_by_idx on public.quotations (created_by);
create index if not exists receipts_created_by_idx on public.receipts (created_by);
