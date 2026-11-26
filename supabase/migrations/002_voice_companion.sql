-- MindCare 2.0 Voice Companion Schema & Privacy Controls
-- Stores metadata and optional user-approved transcripts only. Raw audio is NEVER stored.

create table if not exists public.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),
  provider_mode text not null check (provider_mode in ('openai_realtime', 'demo_pipeline')),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  save_transcript boolean not null default false,
  error_code text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.voice_transcripts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.voice_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  speaker text not null check (speaker in ('user', 'assistant')),
  language text not null check (language in ('en', 'hi', 'mr')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_voice_sessions_user on public.voice_sessions(user_id, started_at desc);
create index if not exists idx_voice_transcripts_session on public.voice_transcripts(session_id, created_at asc);

alter table public.voice_sessions enable row level security;
alter table public.voice_transcripts enable row level security;

-- Patients manage their own voice sessions & transcripts
create policy "Users manage own voice sessions" on public.voice_sessions
  for all using (auth.uid() = user_id);

create policy "Users manage own voice transcripts" on public.voice_transcripts
  for all using (auth.uid() = user_id);

-- Caregivers can view metadata only if actively linked & consented
create policy "Authorized caregivers view voice session metadata" on public.voice_sessions
  for select using (public.is_authorized_caregiver(user_id));
