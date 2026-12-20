-- 0004_password_reset_security.sql
-- Adds E.164 mobile support, session revocation versioning, and hashed single-use password reset tokens

alter table public.profiles
  add column if not exists phone_e164 text unique,
  add column if not exists session_version integer not null default 1;

create table if not exists public.password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('email', 'sms')),
  identifier_hash text not null,
  otp_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  locked_until timestamptz,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_prt_identifier_hash
  on public.password_reset_tokens (identifier_hash, created_at desc);

-- Strict server-only access (no direct client select/insert/update)
alter table public.password_reset_tokens enable row level security;
