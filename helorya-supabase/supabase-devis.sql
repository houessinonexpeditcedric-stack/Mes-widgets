-- HELORYA SERVICES — historique des devis (à lancer une seule fois dans Supabase > SQL Editor)
-- Accessible uniquement à l'administratrice (fonction is_admin() déjà créée par supabase-setup.sql).

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_name text,
  company text,
  client_email text,
  project text,
  lines jsonb not null default '[]'::jsonb,
  currency text not null default 'XOF',
  rate numeric not null default 600,
  urgent boolean not null default false,
  discount numeric not null default 0,
  delay text,
  valid_days integer not null default 30,
  terms text,
  notes text,
  status text not null default 'Brouillon',
  total_usd numeric not null default 0
);

alter table public.quotes enable row level security;

drop policy if exists quotes_admin_all on public.quotes;
create policy quotes_admin_all on public.quotes
  for all using (public.is_admin()) with check (public.is_admin());

-- Langue du devis (français / anglais) — ajoutée plus tard, sans danger si relancée
alter table public.quotes add column if not exists lang text not null default 'fr';

-- Factures et contrats (même table que les devis) — sans danger si relancée
alter table public.quotes add column if not exists kind text not null default 'devis';
alter table public.quotes add column if not exists client_address text;
alter table public.quotes add column if not exists due_date date;
alter table public.quotes add column if not exists paid numeric not null default 0;
alter table public.quotes add column if not exists link_number text;
