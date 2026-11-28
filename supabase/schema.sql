-- SOL BREACH Supabase Schema
-- Run this inside Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

create table if not exists public.runs (
  id text primary key,
  api_key_hash text unique,
  callsign text not null,
  player_wallet text,
  is_ai_agent boolean not null default true,
  seed bigint not null,
  status text not null,
  phase text not null,
  floor integer not null default 1,
  max_floor_reached integer not null default 1,
  turn integer not null default 0,
  score integer not null default 0,
  state_json jsonb not null,
  move_log jsonb not null default '[]'::jsonb,
  start_tx_sig text,
  settle_tx_sig text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_runs_leaderboard
  on public.runs (score desc, created_at desc);

create index if not exists idx_runs_agent_status
  on public.runs (is_ai_agent, status);

create index if not exists idx_runs_created_at
  on public.runs (created_at desc);

-- Enable RLS; server API routes use SUPABASE_SERVICE_ROLE_KEY,
-- and public spectators never read api_key_hash directly.
alter table public.runs enable row level security;

create or replace view public.public_runs as
  select
    id,
    callsign,
    player_wallet,
    is_ai_agent,
    seed,
    status,
    phase,
    floor,
    max_floor_reached,
    turn,
    score,
    state_json,
    move_log,
    start_tx_sig,
    settle_tx_sig,
    created_at,
    updated_at
  from public.runs;

grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on table public.runs to postgres, service_role;
grant select on table public.public_runs to anon, authenticated, service_role;
