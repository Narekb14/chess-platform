create or replace function public.owns_coach_profile(target_coach_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.coaches c
    join public.profiles p on p.id = c.user_id
    where c.id = target_coach_id
      and c.user_id = (select auth.uid())
      and p.role = 'coach'
  );
$$;

create or replace function public.get_my_coach_profile()
returns setof public.coaches
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;

  return query
  select c.*
  from public.coaches c
  where c.user_id = auth.uid();
end;
$$;

create or replace function public.admin_list_coaches(
  p_search text default null,
  p_status text default 'all',
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(left(lower(trim(coalesce(p_search, ''))), 100), '');
  v_status text := coalesce(p_status, 'all');
  v_result jsonb;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if v_status not in ('all', 'pending', 'rejected', 'approved', 'inactive') then
    raise exception 'Invalid coach status filter' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 100
    or p_offset is null or p_offset < 0 or p_offset > 100000 then
    raise exception 'Invalid pagination arguments' using errcode = '22023';
  end if;

  with filtered as (
    select
      c.id,
      c.user_id,
      u.email,
      p.full_name as account_name,
      c.first_name,
      c.last_name,
      c.search_name,
      c.slug,
      c.bio,
      c.experience_years,
      c.chess_title,
      c.rating,
      c.hourly_price,
      c.location,
      c.teaching_languages,
      c.teaching_formats,
      c.specializations,
      c.avatar_url,
      c.achievements,
      c.is_approved,
      c.is_active,
      c.created_at,
      c.updated_at,
      case
        when c.is_approved and c.is_active then 'approved'
        when c.is_approved then 'inactive'
        when c.is_active then 'pending'
        else 'rejected'
      end as review_status
    from public.coaches c
    left join public.profiles p on p.id = c.user_id
    left join auth.users u on u.id = c.user_id
    where
      (
        v_status = 'all'
        or (v_status = 'pending' and not c.is_approved and c.is_active)
        or (v_status = 'rejected' and not c.is_approved and not c.is_active)
        or (v_status = 'approved' and c.is_approved and c.is_active)
        or (v_status = 'inactive' and c.is_approved and not c.is_active)
      )
      and (
        v_search is null
        or pg_catalog.strpos(
          lower(pg_catalog.concat_ws(' ', c.first_name, c.last_name, p.full_name, u.email, c.slug)),
          v_search
        ) > 0
      )
  ),
  paged_rows as (
    select *
    from filtered
    order by created_at desc, id
    limit p_limit
    offset p_offset
  )
  select jsonb_build_object(
    'coaches',
    coalesce(
      (
        select jsonb_agg(to_jsonb(paged_rows) order by paged_rows.created_at desc, paged_rows.id)
        from paged_rows
      ),
      '[]'::jsonb
    ),
    'total_count',
    (select count(*) from filtered)
  )
  into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_list_users(
  p_search text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(left(lower(trim(coalesce(p_search, ''))), 100), '');
  v_result jsonb;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 100
    or p_offset is null or p_offset < 0 or p_offset > 100000 then
    raise exception 'Invalid pagination arguments' using errcode = '22023';
  end if;

  with filtered as (
    select
      u.id as user_id,
      u.email,
      u.email_confirmed_at,
      u.created_at,
      u.last_sign_in_at,
      p.full_name,
      p.role
    from auth.users u
    left join public.profiles p on p.id = u.id
    where
      v_search is null
      or pg_catalog.strpos(
        lower(pg_catalog.concat_ws(' ', u.email, p.full_name)),
        v_search
      ) > 0
  ),
  paged_rows as (
    select *
    from filtered
    order by created_at desc, user_id
    limit p_limit
    offset p_offset
  )
  select jsonb_build_object(
    'users',
    coalesce(
      (
        select jsonb_agg(to_jsonb(paged_rows) order by paged_rows.created_at desc, paged_rows.user_id)
        from paged_rows
      ),
      '[]'::jsonb
    ),
    'total_count',
    (select count(*) from filtered)
  )
  into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_review_coach(
  target_coach_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_approved boolean;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;
  if decision is null or decision not in ('approve', 'reject') then
    raise exception 'Decision must be approve or reject' using errcode = '22023';
  end if;

  select c.is_approved
  into v_is_approved
  from public.coaches c
  where c.id = target_coach_id
  for update;

  if not found then
    raise exception 'Coach profile was not found' using errcode = 'P0002';
  end if;
  if decision = 'reject' and v_is_approved then
    raise exception 'Approved coaches must be deactivated instead of rejected' using errcode = '22023';
  end if;

  update public.coaches
  set
    is_approved = (decision = 'approve'),
    is_active = (decision = 'approve')
  where id = target_coach_id;
end;
$$;

create or replace function public.admin_set_coach_active(
  target_coach_id uuid,
  active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;
  if active is null then
    raise exception 'Active state is required' using errcode = '22023';
  end if;

  update public.coaches
  set is_active = active
  where id = target_coach_id
    and is_approved;

  if not found then
    raise exception 'Approved coach profile was not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_delete_coach(target_coach_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_is_approved boolean;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  select c.user_id, c.is_approved
  into v_user_id, v_is_approved
  from public.coaches c
  where c.id = target_coach_id
  for update;

  if not found then
    raise exception 'Coach profile was not found' using errcode = 'P0002';
  end if;
  if v_is_approved then
    raise exception 'Approved coaches must be deactivated instead of deleted' using errcode = '22023';
  end if;

  delete from public.coaches where id = target_coach_id;

  if v_user_id is not null then
    update public.profiles
    set role = 'student'
    where id = v_user_id and role = 'coach';
  end if;
end;
$$;

create or replace function public.admin_set_user_role(
  target_user_id uuid,
  desired_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_role text;
  v_admin_count bigint;
  v_email_confirmed_at timestamptz;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;
  if desired_role is null or desired_role not in ('student', 'coach', 'admin') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(735192, 1);

  select p.role, u.email_confirmed_at
  into v_current_role, v_email_confirmed_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = target_user_id
  for update;

  if not found then
    raise exception 'User profile was not found' using errcode = 'P0002';
  end if;
  if target_user_id = auth.uid() and desired_role is distinct from v_current_role then
    raise exception 'Administrators cannot change their own role' using errcode = '42501';
  end if;
  if desired_role <> 'student' and v_email_confirmed_at is null then
    raise exception 'Email confirmation is required before assigning this role' using errcode = '22023';
  end if;
  if desired_role = 'coach' and not exists (
    select 1 from public.coaches c where c.user_id = target_user_id
  ) then
    raise exception 'Coach role requires an existing coach application' using errcode = '22023';
  end if;
  if v_current_role = 'coach' and desired_role = 'student' then
    update public.coaches
    set
      is_approved = false,
      is_active = false
    where user_id = target_user_id;
  end if;

  if v_current_role = 'admin' and desired_role <> 'admin' then
    select count(*)
    into v_admin_count
    from public.profiles p
    where p.role = 'admin';

    if v_admin_count <= 1 then
      raise exception 'The last administrator cannot be demoted' using errcode = '22023';
    end if;
  end if;

  update public.profiles
  set role = desired_role
  where id = target_user_id;
end;
$$;

revoke update, delete on public.coaches from authenticated;
grant update (
  first_name,
  last_name,
  slug,
  bio,
  experience_years,
  chess_title,
  rating,
  hourly_price,
  location,
  teaching_languages,
  teaching_formats,
  specializations,
  avatar_url,
  achievements
) on public.coaches to authenticated;

drop policy if exists "Coaches can update own profile" on public.coaches;
create policy "Coaches can update own profile"
  on public.coaches for update to authenticated
  using ((select public.owns_coach_profile(id)))
  with check ((select public.owns_coach_profile(id)));

drop policy if exists "Coaches can read own avatar objects" on storage.objects;
create policy "Coaches can read own avatar objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1)
        and (select public.owns_coach_profile(c.id))
    )
  );

drop policy if exists "Coaches upload own avatar objects" on storage.objects;
create policy "Coaches upload own avatar objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1)
        and (select public.owns_coach_profile(c.id))
    )
  );

drop policy if exists "Coaches update own avatar objects" on storage.objects;
create policy "Coaches update own avatar objects"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1)
        and (select public.owns_coach_profile(c.id))
    )
  )
  with check (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1)
        and (select public.owns_coach_profile(c.id))
    )
  );

drop policy if exists "Coaches delete own avatar objects" on storage.objects;
create policy "Coaches delete own avatar objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'coach-avatars'
    and exists (
      select 1 from public.coaches c
      where c.id::text = split_part(name, '/', 1)
        and (select public.owns_coach_profile(c.id))
    )
  );

revoke all on function public.get_my_coach_profile() from public, anon, authenticated;
revoke all on function public.admin_list_coaches(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_list_users(text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_review_coach(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_set_coach_active(uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_delete_coach(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_user_role(uuid, text) from public, anon, authenticated;

grant execute on function public.get_my_coach_profile() to authenticated;
grant execute on function public.admin_list_coaches(text, text, integer, integer) to authenticated;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;
grant execute on function public.admin_review_coach(uuid, text) to authenticated;
grant execute on function public.admin_set_coach_active(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_coach(uuid) to authenticated;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;
