create extension if not exists pgcrypto;

create type public.goal_type as enum ('cut', 'maintain', 'lean_bulk');
create type public.biological_sex as enum ('male', 'female');
create type public.preferred_units as enum ('metric', 'imperial');
create type public.activity_level as enum ('sedentary', 'light', 'moderate', 'active', 'very_active');
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snacks');
create type public.photo_pose as enum ('front', 'side', 'back');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 2 and 60),
  age integer not null check (age between 16 and 80),
  sex public.biological_sex not null,
  height_cm numeric(5,2) not null check (height_cm between 120 and 240),
  current_weight_kg numeric(6,2) not null check (current_weight_kg between 35 and 250),
  starting_weight_kg numeric(6,2) not null check (starting_weight_kg between 35 and 250),
  goal_weight_kg numeric(6,2) not null check (goal_weight_kg between 35 and 250),
  estimated_body_fat_percent numeric(5,2),
  goal public.goal_type not null,
  activity_level public.activity_level not null,
  target_calories integer not null check (target_calories between 1000 and 6000),
  target_protein_g integer not null check (target_protein_g between 50 and 350),
  target_fat_g integer not null check (target_fat_g between 20 and 200),
  target_carbs_g integer not null check (target_carbs_g between 0 and 600),
  preferred_units public.preferred_units not null default 'metric',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  steps integer not null default 0 check (steps >= 0),
  sleep_hours numeric(4,2),
  energy_score integer check (energy_score between 1 and 10),
  hunger_score integer check (hunger_score between 1 and 10),
  adherence_score integer check (adherence_score between 1 and 10),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, date)
);

create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  food_name text not null,
  serving_size text not null,
  calories integer not null check (calories >= 0),
  protein_g numeric(6,2) not null check (protein_g >= 0),
  carbs_g numeric(6,2) not null check (carbs_g >= 0),
  fat_g numeric(6,2) not null check (fat_g >= 0),
  meal_type public.meal_type not null,
  date date not null,
  logged_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.body_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  body_weight_kg numeric(6,2) not null check (body_weight_kg between 35 and 250),
  waist_cm numeric(6,2),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, date)
);

create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body_log_id uuid references public.body_logs(id) on delete set null,
  pose public.photo_pose not null,
  image_path text not null,
  image_url text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.training_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  training_session text not null,
  exercises jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.cardio_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  activity text not null,
  duration_min integer not null check (duration_min > 0),
  distance_km numeric(6,2),
  calories_burned integer,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ai_weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  estimated_body_fat_range text not null,
  cut_or_bulk_recommendation text not null,
  calorie_adjustment text not null,
  protein_recommendation text not null,
  training_notes text not null,
  cardio_notes text not null,
  risk_warnings jsonb not null default '[]'::jsonb,
  next_7_day_plan jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, week_start)
);

create index if not exists idx_food_entries_user_date on public.food_entries (user_id, date desc);
create index if not exists idx_body_logs_user_date on public.body_logs (user_id, date desc);
create index if not exists idx_training_logs_user_date on public.training_logs (user_id, date desc);
create index if not exists idx_cardio_logs_user_date on public.cardio_logs (user_id, date desc);
create index if not exists idx_weekly_reports_user_week on public.ai_weekly_reports (user_id, week_start desc);
create index if not exists idx_progress_photos_user_created_at on public.progress_photos (user_id, created_at desc);

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_daily_checkins_updated_at
before update on public.daily_checkins
for each row execute function public.set_updated_at();

create trigger set_food_entries_updated_at
before update on public.food_entries
for each row execute function public.set_updated_at();

create trigger set_body_logs_updated_at
before update on public.body_logs
for each row execute function public.set_updated_at();

create trigger set_progress_photos_updated_at
before update on public.progress_photos
for each row execute function public.set_updated_at();

create trigger set_training_logs_updated_at
before update on public.training_logs
for each row execute function public.set_updated_at();

create trigger set_cardio_logs_updated_at
before update on public.cardio_logs
for each row execute function public.set_updated_at();

create trigger set_ai_weekly_reports_updated_at
before update on public.ai_weekly_reports
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.food_entries enable row level security;
alter table public.body_logs enable row level security;
alter table public.progress_photos enable row level security;
alter table public.training_logs enable row level security;
alter table public.cardio_logs enable row level security;
alter table public.ai_weekly_reports enable row level security;

create policy "Users manage own profile"
on public.profiles
for all
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Users manage own daily checkins"
on public.daily_checkins
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own food entries"
on public.food_entries
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own body logs"
on public.body_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own progress photos"
on public.progress_photos
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own training logs"
on public.training_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own cardio logs"
on public.cardio_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own weekly reports"
on public.ai_weekly_reports
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
