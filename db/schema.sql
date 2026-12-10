-- Forge Postgres schema (Neon / Postgres)
-- Safe to apply on an existing database: does not modify or delete existing rows.

create table if not exists public.workouts (
  id bigint generated always as identity primary key,
  performed_on date not null default current_date,
  exercise text not null,
  sets integer not null default 1 check (sets > 0),
  reps integer check (reps >= 0),
  weight_kg numeric(6, 2) check (weight_kg >= 0),
  duration_sec integer check (duration_sec >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists workouts_date_idx
  on public.workouts (performed_on desc);

create or replace view public.workout_daily as
select
  performed_on,
  exercise,
  sum(sets * coalesce(reps, 0)) as total_reps,
  sum(sets * coalesce(reps, 0) * coalesce(weight_kg, 0)) as volume_kg
from public.workouts
group by performed_on, exercise;
