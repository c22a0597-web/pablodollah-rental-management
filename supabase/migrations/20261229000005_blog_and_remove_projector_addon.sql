-- Remove projector add-on (RM30) and add Supabase-backed Blog posts table
delete from public.products where slug = 'projector-addon';

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (length(trim(title)) >= 3),
  excerpt text not null default '',
  content text not null default '',
  cover_image_url text,
  author_name text not null default 'pablodollahrentalservices',
  category text not null default 'Gaming Tips',
  is_published boolean not null default true,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_published_idx on public.blog_posts (is_published, published_at desc);

create trigger blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

alter table public.blog_posts enable row level security;

grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
grant select, insert, update, delete on public.blog_posts to service_role;

create policy "Public can read published blog posts" on public.blog_posts for select to anon using (is_published = true);
create policy "Admins can view all blog posts" on public.blog_posts for select to authenticated using (is_published = true or private.is_admin());
create policy "Admins can insert blog posts" on public.blog_posts for insert to authenticated with check (private.is_admin());
create policy "Admins can update blog posts" on public.blog_posts for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Super admins can delete blog posts" on public.blog_posts for delete to authenticated using (private.is_super_admin());
