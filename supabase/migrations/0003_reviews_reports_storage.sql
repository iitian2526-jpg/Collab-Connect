-- 0003_reviews_reports_storage.sql
-- Post-collaboration reviews, safety/abuse reports, and verified media storage bucket

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (collaboration_id, reviewer_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('creator', 'brand', 'campaign', 'message')),
  target_id text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
alter table public.reports enable row level security;

create policy "Reviews are publicly readable" on public.reviews
  for select using (true);

create policy "Participants create reviews for their collaborations" on public.reviews
  for insert with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.collaborations col
      where col.id = collaboration_id
        and (col.brand_id = auth.uid() or col.creator_id = auth.uid())
    )
  );

create policy "Users view own reports; admins view all" on public.reports
  for select using (
    auth.uid() = reporter_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Authenticated users create reports" on public.reports
  for insert with check (auth.uid() = reporter_id);

create policy "Admins update report status" on public.reports
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Storage bucket with 5MB cap and strict MIME allowlist
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'collabconnect-media',
  'collabconnect-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

create policy "Public read collabconnect-media" on storage.objects
  for select using (bucket_id = 'collabconnect-media');

create policy "Users upload only to their own folder" on storage.objects
  for insert with check (
    bucket_id = 'collabconnect-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete only their own media" on storage.objects
  for delete using (
    bucket_id = 'collabconnect-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
