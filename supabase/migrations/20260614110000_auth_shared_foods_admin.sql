do $$
begin
  alter type public.goal_type add value if not exists 'muscle_gain';
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter type public.goal_type add value if not exists 'body_recomposition';
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'profile_role') then
    create type public.profile_role as enum ('user', 'admin');
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'food_status') then
    create type public.food_status as enum ('pending', 'approved', 'rejected');
  end if;
end
$$;

do $$
begin
  if to_regclass('public.ai_weekly_reports') is not null
     and to_regclass('public.weekly_checkin_reports') is null then
    alter table public.ai_weekly_reports rename to weekly_checkin_reports;
  end if;
end
$$;

alter table public.profiles
add column if not exists role public.profile_role not null default 'user';

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  brand text,
  serving_size_g numeric(8,2) not null check (serving_size_g > 0),
  calories numeric(8,2) not null check (calories >= 0),
  protein_g numeric(8,2) not null check (protein_g >= 0),
  carbs_g numeric(8,2) not null check (carbs_g >= 0),
  fat_g numeric(8,2) not null check (fat_g >= 0),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  status public.food_status not null default 'pending',
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.food_entries
add column if not exists source_food_id uuid references public.foods(id) on delete set null;

create index if not exists idx_foods_status_name on public.foods (status, name);
create index if not exists idx_foods_submitted_by_status on public.foods (submitted_by, status);
create index if not exists idx_weekly_checkin_reports_user_week on public.weekly_checkin_reports (user_id, week_start desc);

drop trigger if exists set_foods_updated_at on public.foods;
create trigger set_foods_updated_at
before update on public.foods
for each row execute function public.set_updated_at();

drop trigger if exists set_weekly_checkin_reports_updated_at on public.weekly_checkin_reports;
create trigger set_weekly_checkin_reports_updated_at
before update on public.weekly_checkin_reports
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

alter table public.weekly_checkin_reports enable row level security;
alter table public.foods enable row level security;

drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles
for select
using (auth.uid() = id);

create policy "Users can insert own profile"
on public.profiles
for insert
with check (
  auth.uid() = id
  and role = 'user'
);

create policy "Users can update own profile without role escalation"
on public.profiles
for update
using (auth.uid() = id)
with check (
  auth.uid() = id
  and role = (
    select profiles.role
    from public.profiles
    where profiles.id = auth.uid()
  )
);

create policy "Admins can manage profiles"
on public.profiles
for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Users manage own weekly reports" on public.weekly_checkin_reports;
create policy "Users manage own weekly reports"
on public.weekly_checkin_reports
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can view approved foods and own pending foods" on public.foods;
create policy "Users can view approved foods and own pending foods"
on public.foods
for select
using (
  public.is_admin()
  or status = 'approved'
  or (submitted_by = auth.uid() and status = 'pending')
);

drop policy if exists "Users can submit foods" on public.foods;
create policy "Users can submit foods"
on public.foods
for insert
with check (
  submitted_by = auth.uid()
  and status = 'pending'
  and verified_by is null
  and verified_at is null
);

drop policy if exists "Admins can update foods" on public.foods;
create policy "Admins can update foods"
on public.foods
for update
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can delete foods" on public.foods;
create policy "Admins can delete foods"
on public.foods
for delete
using (public.is_admin());
