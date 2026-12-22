create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
    and auth.uid() is not null
    and not public.is_marketplace_admin() then
    if old.role <> 'student'
      or new.role <> 'coach'
      or current_setting('app.allow_coach_application', true) is distinct from 'on'
      or not exists (
        select 1
        from public.coaches c
        where c.user_id = old.id
          and not c.is_approved
          and c.is_active
      ) then
      raise exception 'Profile role changes require an administrator process';
    end if;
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
      or (
        current_setting('app.allow_coach_application', true) is distinct from 'on'
        and not exists (
          select 1 from public.profiles
          where id = auth.uid() and role = 'coach'
        )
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

create or replace function public.submit_coach_application()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_full_name text;
  v_role text;
  v_first_name text;
  v_last_name text;
  v_coach_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;

  select p.full_name, p.role
  into v_full_name, v_role
  from public.profiles p
  where p.id = v_user_id
  for update;

  if not found then
    raise exception 'Profile was not found';
  end if;

  select c.id into v_coach_id
  from public.coaches c
  where c.user_id = v_user_id;

  if found then
    if v_role = 'coach' then
      return v_coach_id;
    end if;
    raise exception 'A coach profile already exists for this account';
  end if;

  if v_role <> 'student' then
    raise exception 'Only student accounts can submit a coach application';
  end if;

  v_full_name := regexp_replace(trim(coalesce(v_full_name, '')), '\s+', ' ', 'g');
  v_first_name := split_part(v_full_name, ' ', 1);
  v_last_name := trim(substr(v_full_name, char_length(v_first_name) + 1));

  if char_length(v_first_name) < 1
    or char_length(v_first_name) > 100
    or char_length(v_last_name) < 1
    or char_length(v_last_name) > 100 then
    raise exception 'A coach application requires a first name and a last name';
  end if;

  perform set_config('app.allow_coach_application', 'on', true);

  insert into public.coaches (
    user_id,
    first_name,
    last_name,
    slug,
    is_approved,
    is_active
  )
  values (
    v_user_id,
    v_first_name,
    v_last_name,
    'coach-' || replace(v_user_id::text, '-', ''),
    false,
    true
  )
  returning id into v_coach_id;

  update public.profiles
  set role = 'coach'
  where id = v_user_id;

  return v_coach_id;
end;
$$;

revoke all on function public.submit_coach_application() from public, anon, authenticated;
grant execute on function public.submit_coach_application() to authenticated;
