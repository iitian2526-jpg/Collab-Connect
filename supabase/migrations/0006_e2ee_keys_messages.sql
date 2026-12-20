-- 0006_e2ee_keys_messages.sql
-- End-to-End Encryption (ECDH P-256 public keys + AES-256-GCM encrypted message payloads)

create table if not exists public.user_e2ee_keys (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  public_key_jwk jsonb not null,
  key_fingerprint text not null,
  updated_at timestamptz not null default now()
);

alter table public.user_e2ee_keys enable row level security;

create policy "Authenticated users read E2EE public keys" on public.user_e2ee_keys
  for select using (auth.role() = 'authenticated');

create policy "Users manage own E2EE public key" on public.user_e2ee_keys
  for all using (auth.uid() = user_id);

alter table public.messages
  add column if not exists e2ee boolean not null default false,
  add column if not exists ciphertext text,
  add column if not exists iv text,
  add column if not exists sender_key_fingerprint text;
