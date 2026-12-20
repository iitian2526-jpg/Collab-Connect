-- 0002_ai_system.sql
-- Section 13 AI configuration, responsible learning, usage/cost logs, and audit tables

create table if not exists public.ai_settings (
  id integer primary key default 1 check (id = 1),
  ai_enabled boolean not null default true,
  feature_flags jsonb not null default '{
    "discovery": true,
    "profileBuilder": true,
    "campaignAssistant": true,
    "proposalAssistant": true,
    "collaborationAssistant": true,
    "responsibleLearning": true
  }'::jsonb,
  matching_weights jsonb not null default '{
    "niche": 22,
    "location": 14,
    "language": 12,
    "platform": 14,
    "budget": 14,
    "engagement": 8,
    "portfolio": 10,
    "availability": 6
  }'::jsonb,
  free_daily_limit integer not null default 20,
  premium_daily_limit integer not null default 150,
  premium_only_features text[] not null default '{}',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.ai_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  feature text not null check (feature in ('discovery', 'profile', 'campaign', 'proposal', 'collab')),
  provider text not null,
  model text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  estimated_cost_usd numeric(10,6) not null default 0,
  latency_ms integer not null default 0,
  status text not null check (status in ('success', 'fallback', 'rate_limited', 'error')),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  context_type text not null,
  context_id text not null default '',
  title text not null default 'AI Assistant Session',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_recommendation_signals (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null check (actor_role in ('brand', 'creator', 'admin')),
  signal_type text not null check (signal_type in ('search', 'profile_visit', 'shortlist', 'contact', 'application', 'accepted', 'completed')),
  creator_id uuid references public.profiles(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_recommendation_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  context_type text not null check (context_type in ('creator_match', 'campaign_match', 'profile_suggestion', 'proposal', 'collaboration')),
  target_id text not null,
  rating text not null check (rating in ('helpful', 'inaccurate')),
  reason text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed')),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_cache (
  cache_key text primary key,
  feature text not null,
  response_json jsonb not null,
  expires_at timestamptz not null
);

alter table public.ai_settings enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.ai_audit_logs enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_recommendation_signals enable row level security;
alter table public.ai_recommendation_feedback enable row level security;
alter table public.ai_cache enable row level security;

create policy "Authenticated users read ai_settings" on public.ai_settings
  for select using (auth.role() = 'authenticated');

create policy "Admins manage ai_settings" on public.ai_settings
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users view own usage logs; admins view all" on public.ai_usage_logs
  for select using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users insert own usage logs" on public.ai_usage_logs
  for insert with check (auth.uid() = user_id);

create policy "Admins view audit logs" on public.ai_audit_logs
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Admins insert audit logs" on public.ai_audit_logs
  for insert with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or auth.uid() = actor_id
  );

create policy "Users insert own recommendation signals" on public.ai_recommendation_signals
  for insert with check (auth.uid() = actor_id);

create policy "Admins read aggregated signals" on public.ai_recommendation_signals
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or auth.uid() = actor_id
  );

create policy "Authenticated users read non-sensitive ai_cache" on public.ai_cache
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users write non-sensitive ai_cache" on public.ai_cache
  for insert with check (auth.role() = 'authenticated');

create policy "Users manage own ai conversations" on public.ai_conversations
  for all using (auth.uid() = user_id);

create policy "Users submit own feedback; admins review all" on public.ai_recommendation_feedback
  for select using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users insert own feedback" on public.ai_recommendation_feedback
  for insert with check (auth.uid() = user_id);
