-- MindCare 2.0 Initial PostgreSQL Schema & Row Level Security (RLS)
-- Run via Supabase SQL Editor or `supabase db push`

create extension if not exists "pgcrypto";

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('patient', 'caregiver')),
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),
  daily_goal integer not null default 2 check (daily_goal between 1 and 10),
  large_text boolean not null default false,
  reduced_motion boolean not null default false,
  consent_accepted boolean not null default false,
  consent_updated_at timestamptz not null default now(),
  link_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. patient_caregiver_links
create table if not exists public.patient_caregiver_links (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  caregiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'revoked')),
  can_view_activity boolean not null default true,
  can_view_ai_insights boolean not null default true,
  can_manage_reminders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id, caregiver_id)
);

-- 3. consent_records
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null,
  accepted boolean not null,
  recorded_at timestamptz not null default now()
);

-- 4. games
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  default_difficulty text not null default 'easy',
  created_at timestamptz not null default now()
);

insert into public.games (slug, name, category, default_difficulty)
values
  ('memory-match', 'Memory Match', 'memory', 'easy'),
  ('pattern-recognition', 'Pattern Recognition', 'logic', 'easy'),
  ('attention-challenge', 'Attention Challenge', 'attention', 'easy'),
  ('number-sequence', 'Number Sequence', 'numeracy', 'easy'),
  ('object-recall', 'Object Recall', 'memory', 'easy')
on conflict (slug) do nothing;

-- 5. game_sessions
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid references public.games(id),
  game_slug text not null,
  started_at timestamptz not null,
  completed_at timestamptz not null default now(),
  score integer not null check (score >= 0),
  accuracy numeric(5,2) not null check (accuracy >= 0 and accuracy <= 100),
  response_time numeric(10,2) not null check (response_time >= 0),
  attempts integer not null check (attempts >= 1),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now()
);

-- 6. performance_metrics
create table if not exists public.performance_metrics (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  sessions_count integer not null default 0,
  avg_accuracy numeric(5,2),
  avg_response_time numeric(10,2),
  created_at timestamptz not null default now()
);

-- 7. recommendations
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  recommended_game text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  observed text not null,
  why_it_matters text not null,
  next_step text not null,
  mode text not null check (mode in ('baseline', 'ml_model')),
  model_version text not null,
  created_at timestamptz not null default now()
);

-- 8. anomaly_events
create table if not exists public.anomaly_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  metric text not null check (metric in ('accuracy', 'response_time', 'frequency')),
  description text not null,
  baseline_value numeric(10,2),
  observed_value numeric(10,2),
  requires_review boolean not null default true,
  reviewed boolean not null default false,
  mode text not null check (mode in ('statistical_baseline', 'isolation_forest')),
  detected_at timestamptz not null default now()
);

-- 9. reminders
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  notes text,
  date date not null,
  time time not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_sessions_patient_completed on public.game_sessions(patient_id, completed_at desc);
create index if not exists idx_links_caregiver_active on public.patient_caregiver_links(caregiver_id, status);
create index if not exists idx_reminders_user_date on public.reminders(user_id, date);
create index if not exists idx_anomalies_patient on public.anomaly_events(patient_id, detected_at desc);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_links_updated before update on public.patient_caregiver_links
  for each row execute function public.set_updated_at();
create trigger trg_reminders_updated before update on public.reminders
  for each row execute function public.set_updated_at();

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.patient_caregiver_links enable row level security;
alter table public.consent_records enable row level security;
alter table public.games enable row level security;
alter table public.game_sessions enable row level security;
alter table public.performance_metrics enable row level security;
alter table public.recommendations enable row level security;
alter table public.anomaly_events enable row level security;
alter table public.reminders enable row level security;

-- Helper function: checks active consented caregiver link
create or replace function public.is_authorized_caregiver(target_patient_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.patient_caregiver_links l
    join public.profiles p on p.id = l.patient_id
    where l.patient_id = target_patient_id
      and l.caregiver_id = auth.uid()
      and l.status = 'active'
      and p.consent_accepted = true
  );
$$ language sql security definer stable;

-- RLS Policies
create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_authorized_caregiver(id));
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Participants view links" on public.patient_caregiver_links
  for select using (auth.uid() = patient_id or auth.uid() = caregiver_id);
create policy "Patients manage own links" on public.patient_caregiver_links
  for update using (auth.uid() = patient_id or auth.uid() = caregiver_id);
create policy "Caregivers create links" on public.patient_caregiver_links
  for insert with check (auth.uid() = caregiver_id);

create policy "Users manage own consent" on public.consent_records
  for all using (auth.uid() = user_id);

create policy "Authenticated users read games" on public.games
  for select using (auth.role() = 'authenticated');

create policy "Patients and authorized caregivers read sessions" on public.game_sessions
  for select using (auth.uid() = patient_id or public.is_authorized_caregiver(patient_id));
create policy "Patients insert own sessions" on public.game_sessions
  for insert with check (auth.uid() = patient_id);

create policy "Patients and authorized caregivers read metrics" on public.performance_metrics
  for select using (auth.uid() = patient_id or public.is_authorized_caregiver(patient_id));

create policy "Patients and authorized caregivers read recommendations" on public.recommendations
  for select using (auth.uid() = patient_id or public.is_authorized_caregiver(patient_id));

create policy "Patients and authorized caregivers read anomalies" on public.anomaly_events
  for select using (auth.uid() = patient_id or public.is_authorized_caregiver(patient_id));
create policy "Authorized caregivers mark anomalies reviewed" on public.anomaly_events
  for update using (public.is_authorized_caregiver(patient_id));

create policy "Users manage own reminders" on public.reminders
  for all using (auth.uid() = user_id);
