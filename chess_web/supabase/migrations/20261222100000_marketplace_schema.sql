create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 1 and 120),
  role text not null default 'student' check (role in ('student', 'coach', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles alter column role set default 'student';

create table if not exists public.coaches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  first_name text not null check (char_length(trim(first_name)) between 1 and 100),
  last_name text not null check (char_length(trim(last_name)) between 1 and 100),
  search_name text generated always as (first_name || ' ' || last_name) stored,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  bio text,
  experience_years integer check (experience_years is null or experience_years between 0 and 80),
  chess_title text,
  rating integer check (rating is null or rating between 0 and 4000),
  hourly_price numeric(12, 2) check (hourly_price is null or hourly_price >= 0),
  location text,
  teaching_languages text[] not null default '{}',
  teaching_formats text[] not null default '{}' check (teaching_formats <@ array['online', 'in_person', 'hybrid']::text[]),
  specializations text[] not null default '{}',
  avatar_url text,
  achievements jsonb not null default '[]'::jsonb check (jsonb_typeof(achievements) = 'array'),
  is_approved boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coaches_avatar_path_format check (
    avatar_url is null
    or avatar_url ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}[.](jpg|png|webp)$'
  )
);
alter table public.coaches alter column is_approved set default false;
alter table public.coaches alter column is_active set default true;

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.coaches(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text,
  price numeric(12, 2) not null check (price >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes between 1 and 240),
  lessons_count integer check (lessons_count is null or lessons_count between 1 and 100),
  included_services text[] not null default '{}',
  training_format text check (training_format is null or training_format in ('online', 'in_person', 'hybrid')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.packages alter column is_active set default true;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid references public.coaches(id) on delete set null,
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  customer_email text not null check (
    char_length(customer_email) <= 254
    and customer_email ~* '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$'
  ),
  customer_phone text check (customer_phone is null or customer_phone ~ '^[+()0-9 -]{7,20}$'),
  message text not null check (char_length(trim(message)) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'contacted', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);
alter table public.inquiries alter column status set default 'new';

create index if not exists coaches_public_listing_idx
  on public.coaches (created_at desc)
  where is_approved and is_active;
create index if not exists coaches_rating_idx on public.coaches (rating desc);
create index if not exists coaches_hourly_price_idx on public.coaches (hourly_price);
create index if not exists coaches_formats_idx on public.coaches using gin (teaching_formats);
create index if not exists packages_public_listing_idx on public.packages (coach_id, created_at)
  where is_active;
create index if not exists inquiries_coach_created_idx on public.inquiries (coach_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.is_marketplace_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.owns_coach_profile(target_coach_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.coaches
    where id = target_coach_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120), ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
    and (auth.uid() is not null and not public.is_marketplace_admin()) then
    raise exception 'Profile role changes require an administrator process';
  end if;
  return new;
end;
$$;

create or replace function public.guard_coach_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_marketplace_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.user_id is distinct from auth.uid()
      or new.is_approved
      or not new.is_active
      or not exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'coach'
      ) then
      raise exception 'Coach profile creation is not permitted';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.is_approved is distinct from old.is_approved
    or new.is_active is distinct from old.is_active
    or new.rating is distinct from old.rating
    or new.chess_title is distinct from old.chess_title
    or new.achievements is distinct from old.achievements
    or new.created_at is distinct from old.created_at
    or new.user_id is distinct from auth.uid() then
    raise exception 'Verified or administrative coach fields cannot be changed by the profile owner';
  end if;
  return new;
end;
$$;

create or replace function public.guard_inquiry_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.id := gen_random_uuid();
    new.created_at := now();
    new.customer_name := trim(new.customer_name);
    new.customer_email := lower(trim(new.customer_email));
    new.customer_phone := nullif(trim(coalesce(new.customer_phone, '')), '');
    new.message := trim(new.message);
    new.status := 'new';
    return new;
  end if;

  if auth.uid() is null or public.is_marketplace_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.coach_id is distinct from old.coach_id
    or new.customer_name is distinct from old.customer_name
    or new.customer_email is distinct from old.customer_email
    or new.customer_phone is distinct from old.customer_phone
    or new.message is distinct from old.message
    or new.created_at is distinct from old.created_at
    or not public.owns_coach_profile(old.coach_id)
    or not (
      (old.status = 'new' and new.status in ('contacted', 'cancelled'))
      or (old.status = 'contacted' and new.status in ('completed', 'cancelled'))
    ) then
    raise exception 'Inquiry update is not permitted';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard before update on public.profiles
for each row execute function public.guard_profile_role();
drop trigger if exists coaches_updated_at on public.coaches;
create trigger coaches_updated_at before update on public.coaches
for each row execute function public.set_updated_at();
drop trigger if exists coaches_guard on public.coaches;
create trigger coaches_guard before insert or update on public.coaches
for each row execute function public.guard_coach_profile();
drop trigger if exists packages_updated_at on public.packages;
create trigger packages_updated_at before update on public.packages
for each row execute function public.set_updated_at();
drop trigger if exists inquiries_guard on public.inquiries;
create trigger inquiries_guard before insert or update on public.inquiries
for each row execute function public.guard_inquiry_change();
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.coaches enable row level security;
alter table public.packages enable row level security;
alter table public.inquiries enable row level security;

drop policy if exists "Profiles can be read by owner or admin" on public.profiles;
create policy "Profiles can be read by owner or admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_marketplace_admin()));
drop policy if exists "Profiles can be updated by owner or admin" on public.profiles;
create policy "Profiles can be updated by owner or admin"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_marketplace_admin()))
  with check (id = (select auth.uid()) or (select public.is_marketplace_admin()));

drop policy if exists "Published coaches are public" on public.coaches;
create policy "Published coaches are public"
  on public.coaches for select to anon, authenticated
  using (is_approved and is_active);
drop policy if exists "Coaches can read own profile" on public.coaches;
create policy "Coaches can read own profile"
  on public.coaches for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Admins manage coaches" on public.coaches;
create policy "Admins manage coaches"
  on public.coaches for all to authenticated
  using ((select public.is_marketplace_admin()))
  with check ((select public.is_marketplace_admin()));
drop policy if exists "Coaches can create own unapproved profile" on public.coaches;
create policy "Coaches can create own unapproved profile"
  on public.coaches for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not is_approved
    and is_active
  );
drop policy if exists "Coaches can update own profile" on public.coaches;
create policy "Coaches can update own profile"
  on public.coaches for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Published coach packages are public" on public.packages;
create policy "Published coach packages are public"
  on public.packages for select to anon, authenticated
  using (
    is_active and exists (
      select 1 from public.coaches c
      where c.id = coach_id and c.is_approved and c.is_active
    )
  );
drop policy if exists "Coaches manage own packages" on public.packages;
create policy "Coaches manage own packages"
  on public.packages for all to authenticated
  using ((select public.owns_coach_profile(coach_id)))
  with check ((select public.owns_coach_profile(coach_id)));
drop policy if exists "Admins manage packages" on public.packages;
create policy "Admins manage packages"
  on public.packages for all to authenticated
  using ((select public.is_marketplace_admin()))
  with check ((select public.is_marketplace_admin()));

drop policy if exists "Visitors can submit inquiries" on public.inquiries;
create policy "Visitors can submit inquiries"
  on public.inquiries for insert to anon, authenticated
  with check (
    status = 'new'
    and (
      coach_id is null
      or exists (
        select 1 from public.coaches c
        where c.id = coach_id and c.is_approved and c.is_active
      )
    )
  );
drop policy if exists "Coaches can view assigned inquiries" on public.inquiries;
create policy "Coaches can view assigned inquiries"
  on public.inquiries for select to authenticated
  using (coach_id is not null and (select public.owns_coach_profile(coach_id)));
drop policy if exists "Coaches can update assigned inquiry status" on public.inquiries;
create policy "Coaches can update assigned inquiry status"
  on public.inquiries for update to authenticated
  using (coach_id is not null and (select public.owns_coach_profile(coach_id)))
  with check (coach_id is not null and (select public.owns_coach_profile(coach_id)));
drop policy if exists "Admins manage inquiries" on public.inquiries;
create policy "Admins manage inquiries"
  on public.inquiries for all to authenticated
  using ((select public.is_marketplace_admin()))
  with check ((select public.is_marketplace_admin()));

revoke all on public.profiles, public.coaches, public.packages, public.inquiries from public, anon, authenticated;
grant select (
  id, first_name, last_name, search_name, slug, bio, experience_years,
  chess_title, rating, hourly_price, location, teaching_languages,
  teaching_formats, specializations, avatar_url, achievements,
  is_approved, is_active, created_at, updated_at
) on public.coaches to anon, authenticated;
grant select on public.packages to anon, authenticated;
grant insert, update, delete on public.coaches, public.packages to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant insert on public.inquiries to anon, authenticated;
grant select on public.inquiries to authenticated;
grant update on public.inquiries to authenticated;
grant delete on public.inquiries to authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.guard_profile_role() from public, anon, authenticated;
revoke all on function public.guard_coach_profile() from public, anon, authenticated;
revoke all on function public.guard_inquiry_change() from public, anon, authenticated;
revoke all on function public.is_marketplace_admin() from public, anon, authenticated;
revoke all on function public.owns_coach_profile(uuid) from public, anon, authenticated;
grant execute on function public.is_marketplace_admin() to anon, authenticated;
grant execute on function public.owns_coach_profile(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'coach-avatars',
  'coach-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Published coach avatars can be signed" on storage.objects;
create policy "Published coach avatars can be signed"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.avatar_url = name and c.is_approved and c.is_active
    )
  );
drop policy if exists "Coaches can read own avatar objects" on storage.objects;
create policy "Coaches can read own avatar objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Coaches upload own avatar objects" on storage.objects;
create policy "Coaches upload own avatar objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Coaches update own avatar objects" on storage.objects;
create policy "Coaches update own avatar objects"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Coaches delete own avatar objects" on storage.objects;
create policy "Coaches delete own avatar objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Admins manage coach avatars" on storage.objects;
create policy "Admins manage coach avatars"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'coach-avatars'
    and (select public.is_marketplace_admin())
  )
  with check (
    bucket_id = 'coach-avatars'
    and (select public.is_marketplace_admin())
  );


drop policy if exists "Restrict coach avatar reads" on storage.objects;
create policy "Restrict coach avatar reads"
  on storage.objects as restrictive for select to anon, authenticated
  using (
    bucket_id <> 'coach-avatars'
    or (select public.is_marketplace_admin())
    or exists (
      select 1 from public.coaches c
      where c.avatar_url = name and c.is_approved and c.is_active
    )
    or exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Restrict coach avatar uploads" on storage.objects;
create policy "Restrict coach avatar uploads"
  on storage.objects as restrictive for insert to anon, authenticated
  with check (
    bucket_id <> 'coach-avatars'
    or (
      (select auth.uid()) is not null
      and (
        (select public.is_marketplace_admin())
        or exists (
          select 1 from public.coaches c
          where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
        )
      )
    )
  );
drop policy if exists "Restrict coach avatar updates" on storage.objects;
create policy "Restrict coach avatar updates"
  on storage.objects as restrictive for update to anon, authenticated
  using (
    bucket_id <> 'coach-avatars'
    or (select public.is_marketplace_admin())
    or exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id <> 'coach-avatars'
    or (select public.is_marketplace_admin())
    or exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
drop policy if exists "Restrict coach avatar deletes" on storage.objects;
create policy "Restrict coach avatar deletes"
  on storage.objects as restrictive for delete to anon, authenticated
  using (
    bucket_id <> 'coach-avatars'
    or (select public.is_marketplace_admin())
    or exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1) and c.user_id = (select auth.uid())
    )
  );
