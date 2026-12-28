-- =============================================================================
-- PABLODOLLAH RENTAL GAME - Initial Super Admin Setup Script
-- =============================================================================
-- Procedure:
-- 1. Open your Supabase Dashboard -> Authentication -> Users -> Add User.
-- 2. Create your Super Admin user with your real email and a strong password
--    (check "Auto Confirm User").
-- 3. Replace 'admin@yourdomain.com' and 'Your Full Name' below, then run
--    this SQL once in Supabase Dashboard -> SQL Editor.
-- 4. Log in at /admin on your live website.
-- =============================================================================

do $$
declare
  admin_email text := 'admin@yourdomain.com'; -- <-- CHANGE THIS
  admin_name  text := 'Pablodollah Super Admin'; -- <-- CHANGE THIS
  admin_phone text := '01165252900';
  target_uid  uuid;
begin
  select id into target_uid
  from auth.users
  where lower(email) = lower(admin_email)
  limit 1;

  if target_uid is null then
    raise exception 'No auth.users record found for email: %. Create the user in Authentication -> Users first.', admin_email;
  end if;

  -- Store role in app_metadata (never user_metadata)
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"super_admin"}'::jsonb
  where id = target_uid;

  insert into public.profiles (id, full_name, email, phone, role, is_active)
  values (target_uid, admin_name, lower(admin_email), admin_phone, 'super_admin', true)
  on conflict (id) do update
    set role = 'super_admin',
        is_active = true,
        full_name = excluded.full_name,
        phone = excluded.phone;

  raise notice 'Super Admin profile activated for % (%)', admin_email, target_uid;
end;
$$;
