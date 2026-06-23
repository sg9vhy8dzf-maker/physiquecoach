alter table public.daily_checkins
add column if not exists morning_weight_kg numeric(6,2),
add column if not exists mood text check (mood in ('low', 'steady', 'high'));
