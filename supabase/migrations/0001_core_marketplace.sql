-- 0001_core_marketplace.sql
-- Core CollabConnect tables (Sections 1-12) with strict Row-Level Security

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('brand', 'creator', 'admin')),
  full_name text not null,
  email text not null unique,
  avatar_url text,
  location text default '',
  languages text[] default '{}',
  plan_tier text not null default 'free' check (plan_tier in ('free', 'premium')),
  ai_personalization_opt_in boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.creator_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  headline text not null default '',
  bio text not null default '',
  intro text not null default '',
  niche text not null default '',
  categories text[] not null default '{}',
  platforms jsonb not null default '[]'::jsonb,
  primary_platform text not null default 'Instagram',
  follower_count integer not null default 0,
  engagement_rate numeric(5,2),
  engagement_verified boolean not null default false,
  audience_location text default '',
  audience_demographics jsonb,
  audience_demographics_verified boolean not null default false,
  starting_price integer,
  currency text not null default 'INR',
  availability_status text not null default 'available' check (availability_status in ('available', 'limited', 'booked')),
  services jsonb not null default '[]'::jsonb,
  portfolio_items jsonb not null default '[]'::jsonb,
  social_links jsonb not null default '{}'::jsonb,
  content_formats text[] not null default '{}',
  collab_pitch text not null default '',
  brand_intro_message text not null default '',
  past_collaborations_count integer not null default 0,
  portfolio_quality_score numeric(4,2) not null default 0,
  bio_ai_generated boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  company_name text not null,
  industry text not null default '',
  website text default '',
  location text default '',
  verified boolean not null default false
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  brief text not null default '',
  category text not null,
  required_platforms text[] not null default '{}',
  deliverables text[] not null default '{}',
  content_requirements text not null default '',
  budget_min integer not null default 0,
  budget_max integer not null default 0,
  currency text not null default 'INR',
  timeline text not null default '',
  selection_criteria text not null default '',
  target_location text default '',
  preferred_languages text[] not null default '{}',
  objective text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  ai_assisted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  pitch text not null,
  proposed_price integer not null,
  questions text[] not null default '{}',
  missing_requirements text[] not null default '{}',
  ai_assisted boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'shortlisted', 'accepted', 'rejected', 'completed')),
  created_at timestamptz not null default now(),
  unique (campaign_id, creator_id)
);

create table if not exists public.shortlists (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  notes text default '',
  created_at timestamptz not null default now(),
  unique (brand_id, creator_id)
);

create table if not exists public.collaborations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,
  brand_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  deliverables_checklist jsonb not null default '[]'::jsonb,
  revision_notes text default '',
  status text not null default 'active' check (status in ('active', 'in_review', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  href text default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.creator_profiles enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.applications enable row level security;
alter table public.shortlists enable row level security;
alter table public.collaborations enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;

-- Policies
create policy "Users read own profile; admins read all" on public.profiles
  for select using (
    auth.uid() = id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Public non-sensitive directory view (never exposes email)
create or replace view public.public_profiles as
  select id, role, full_name, avatar_url, location, languages, plan_tier, created_at
  from public.profiles;

create policy "Public read creator profiles" on public.creator_profiles
  for select using (true);

create policy "Creators manage own creator profile" on public.creator_profiles
  for all using (auth.uid() = user_id);

create policy "Public read brand profiles" on public.brand_profiles
  for select using (true);

create policy "Brands manage own brand profile" on public.brand_profiles
  for all using (auth.uid() = user_id);

create policy "Published campaigns visible to all; drafts only to owner" on public.campaigns
  for select using (status = 'published' or auth.uid() = brand_id);

create policy "Brands manage own campaigns" on public.campaigns
  for all using (auth.uid() = brand_id);

create policy "Applications visible to creator or campaign brand" on public.applications
  for select using (
    auth.uid() = creator_id
    or exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
  );

create policy "Creators create own applications" on public.applications
  for insert with check (auth.uid() = creator_id);

create policy "Campaign brands update application status" on public.applications
  for update using (
    exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
  );

create policy "Brands manage shortlists" on public.shortlists
  for all using (auth.uid() = brand_id);

create policy "Collaborations visible only to participants" on public.collaborations
  for select using (auth.uid() = brand_id or auth.uid() = creator_id);

create policy "Brands create collaborations for own campaigns" on public.collaborations
  for insert with check (
    auth.uid() = brand_id
    and exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
  );

create policy "Collaboration participants update deliverables" on public.collaborations
  for update using (auth.uid() = brand_id or auth.uid() = creator_id);

create policy "Messages visible only to collaboration participants" on public.messages
  for select using (
    exists (
      select 1 from public.collaborations col
      where col.id = collaboration_id
        and (col.brand_id = auth.uid() or col.creator_id = auth.uid())
    )
  );

create policy "Collaboration participants send messages" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.collaborations col
      where col.id = collaboration_id
        and (col.brand_id = auth.uid() or col.creator_id = auth.uid())
    )
  );

create policy "Users read own notifications" on public.notifications
  for select using (auth.uid() = user_id);

create policy "Users mark own notifications read" on public.notifications
  for update using (auth.uid() = user_id);

create policy "Authenticated actors create notifications" on public.notifications
  for insert with check (auth.role() = 'authenticated');
