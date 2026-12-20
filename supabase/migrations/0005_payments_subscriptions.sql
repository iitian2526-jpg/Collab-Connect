-- 0005_payments_subscriptions.sql
-- CollabConnect Premium Subscriptions, Brand-Creator Escrow Payments, and Creator Payout Accounts

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code text not null check (plan_code in ('free', 'creator_pro', 'brand_growth')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  amount_inr integer not null default 0,
  provider text not null default 'razorpay',
  provider_order_id text default '',
  provider_payment_id text default '',
  status text not null default 'pending' check (status in ('pending', 'active', 'cancelled', 'expired')),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.escrow_payments (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  brand_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  gross_amount_inr integer not null check (gross_amount_inr > 0),
  platform_fee_percent numeric(4,2) not null default 8.00 check (platform_fee_percent between 5 and 10),
  platform_fee_inr integer not null default 0,
  creator_payout_inr integer not null default 0,
  provider text not null default 'razorpay',
  provider_order_id text default '',
  provider_payment_id text default '',
  status text not null default 'created' check (status in ('created', 'escrow_funded', 'released', 'refunded', 'failed')),
  approved_by_brand_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.creator_payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  account_holder_name text not null,
  upi_id text default '',
  bank_last4 text default '',
  ifsc_code text default '',
  kyc_status text not null default 'pending' check (kyc_status in ('pending', 'verified', 'rejected')),
  razorpay_linked_account_id text default '',
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.escrow_payments enable row level security;
alter table public.creator_payout_accounts enable row level security;

create policy "Users view own subscriptions; admins view all" on public.subscriptions
  for select using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Users create own subscription orders" on public.subscriptions
  for insert with check (auth.uid() = user_id);

create policy "Escrow visible only to collaboration participants or admin" on public.escrow_payments
  for select using (
    auth.uid() = brand_id
    or auth.uid() = creator_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Brands create escrow for own collaborations" on public.escrow_payments
  for insert with check (auth.uid() = brand_id);

create policy "Brands release escrow for own collaborations" on public.escrow_payments
  for update using (auth.uid() = brand_id);

create policy "Creators manage own payout account" on public.creator_payout_accounts
  for all using (auth.uid() = user_id);
