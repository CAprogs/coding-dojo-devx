-- Shared progress of the dojo participants, grouped by cohort.
-- Tables are read-only through the API: every write goes through a function that checks the caller.

create schema private;
revoke all on schema private from public, anon, authenticated;

create table public.cohorts (
    id uuid primary key default gen_random_uuid(),
    code text not null unique,
    name text not null check (char_length(name) between 1 and 80),
    created_at timestamptz not null default now()
);

create table public.profiles (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null unique references auth.users (id) on delete cascade,
    cohort_id uuid not null references public.cohorts (id) on delete cascade,
    pseudo text not null check (char_length(pseudo) between 1 and 40),
    state jsonb not null default '{}' check (jsonb_typeof(state) = 'object' and char_length(state::text) <= 10000),
    generation integer not null default 0,
    updated_at timestamptz not null default now()
);

create unique index profiles_pseudo_per_cohort on public.profiles (cohort_id, lower(pseudo));

create table private.facilitator_code (
    singleton boolean primary key default true check (singleton),
    hash text not null
);

create table private.facilitators (
    user_id uuid primary key references auth.users (id) on delete cascade,
    claimed_at timestamptz not null default now()
);

create table private.code_attempts (
    user_id uuid not null references auth.users (id) on delete cascade,
    attempted_at timestamptz not null default now()
);

-- Run by the project owner in the SQL editor; a new code signs every facilitator out.
create function private.set_facilitator_code(new_code text) returns void
language plpgsql set search_path = '' as $$
begin
    if char_length(coalesce(new_code, '')) < 12 then
        raise exception 'The facilitator code needs at least 12 characters';
    end if;
    insert into private.facilitator_code (hash)
    values (extensions.crypt(new_code, extensions.gen_salt('bf')))
    on conflict (singleton) do update set hash = excluded.hash;
    delete from private.facilitators where true;
    delete from private.code_attempts where true;
end $$;

create function public.is_facilitator() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from private.facilitators where user_id = auth.uid())
$$;

create function public.my_cohort() returns uuid
language sql stable security definer set search_path = '' as $$
    select cohort_id from public.profiles where user_id = auth.uid()
$$;

create function private.require_facilitator() returns void
language plpgsql set search_path = '' as $$
begin
    if not public.is_facilitator() then
        raise exception 'facilitator_only' using errcode = '42501';
    end if;
end $$;

-- Returns false rather than raising, so that the failed attempt is kept.
create function public.claim_facilitator(attempt text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null then
        return false;
    end if;
    delete from private.code_attempts where attempted_at < now() - interval '15 minutes';
    if (select count(*) from private.code_attempts where user_id = auth.uid()) >= 5 then
        return false;
    end if;
    if exists (select 1 from private.facilitator_code where hash = extensions.crypt(attempt, hash)) then
        insert into private.facilitators (user_id) values (auth.uid()) on conflict do nothing;
        return true;
    end if;
    insert into private.code_attempts (user_id) values (auth.uid());
    return false;
end $$;

create function public.release_facilitator() returns void
language sql security definer set search_path = '' as $$
    delete from private.facilitators where user_id = auth.uid()
$$;

-- Lets the sign-up form reject a wrong invitation code before creating an account.
create function public.cohort_name(invitation text) returns text
language sql stable security definer set search_path = '' as $$
    select name from public.cohorts where code = upper(btrim(invitation))
$$;

create function public.join_cohort(invitation text, nickname text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
    target uuid;
    profile public.profiles;
begin
    if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
        raise exception 'account_required' using errcode = '42501';
    end if;
    select * into profile from public.profiles where user_id = auth.uid();
    if found then
        return profile;
    end if;
    select id into target from public.cohorts where code = upper(btrim(invitation));
    if target is null then
        raise exception 'unknown_cohort';
    end if;
    insert into public.profiles (user_id, cohort_id, pseudo)
    values (auth.uid(), target, btrim(regexp_replace(nickname, '\s+', ' ', 'g')))
    returning * into profile;
    return profile;
exception
    when unique_violation then
        raise exception 'pseudo_taken';
end $$;

-- A stale generation means the progress was reset elsewhere: nothing is written.
-- No row returned means the profile no longer exists.
create function public.save_progress(known_generation integer, new_state jsonb) returns setof public.profiles
language plpgsql security definer set search_path = '' as $$
begin
    update public.profiles set state = new_state, updated_at = now()
    where user_id = auth.uid() and generation = known_generation;
    return query select * from public.profiles where user_id = auth.uid();
end $$;

create function private.require_owner_or_facilitator(account uuid) returns void
language plpgsql set search_path = '' as $$
begin
    if account is distinct from auth.uid() and not public.is_facilitator() then
        raise exception 'not_allowed' using errcode = '42501';
    end if;
end $$;

create function public.reset_progress(profile_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
    account uuid := (select user_id from public.profiles where id = profile_id);
begin
    perform private.require_owner_or_facilitator(account);
    update public.profiles set state = '{}', generation = generation + 1, updated_at = now()
    where id = profile_id;
end $$;

create function public.delete_account(profile_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
    account uuid := (select user_id from public.profiles where id = profile_id);
begin
    perform private.require_owner_or_facilitator(account);
    delete from auth.users where id = account;
end $$;

create function public.set_participant_password(profile_id uuid, new_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare
    account uuid;
begin
    perform private.require_facilitator();
    if char_length(coalesce(new_password, '')) not between 8 and 72 then
        raise exception 'weak_password';
    end if;
    select user_id into account from public.profiles where id = profile_id;
    if account is null or account = auth.uid()
        or exists (select 1 from private.facilitators where user_id = account) then
        raise exception 'not_allowed' using errcode = '42501';
    end if;
    update auth.users
    set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')), updated_at = now()
    where id = account;
    delete from auth.sessions where user_id = account;
end $$;

create function public.create_cohort(cohort_name text) returns public.cohorts
language plpgsql security definer set search_path = '' as $$
declare
    cohort public.cohorts;
begin
    perform private.require_facilitator();
    insert into public.cohorts (code, name)
    values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), btrim(cohort_name))
    returning * into cohort;
    return cohort;
end $$;

create function public.delete_cohort(cohort_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
    perform private.require_facilitator();
    delete from auth.users
    where id in (select p.user_id from public.profiles p where p.cohort_id = delete_cohort.cohort_id)
        and id <> auth.uid();
    delete from public.cohorts c where c.id = delete_cohort.cohort_id;
end $$;

alter table public.cohorts enable row level security;
alter table public.profiles enable row level security;

revoke all on public.cohorts, public.profiles from anon, authenticated;
grant select on public.cohorts, public.profiles to authenticated;

create policy cohorts_read on public.cohorts for select to authenticated
using (id = (select public.my_cohort()) or (select public.is_facilitator()));

create policy profiles_read on public.profiles for select to authenticated
using (cohort_id = (select public.my_cohort()) or (select public.is_facilitator()));

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on all functions in schema public to authenticated;
grant execute on function public.cohort_name(text) to anon;
