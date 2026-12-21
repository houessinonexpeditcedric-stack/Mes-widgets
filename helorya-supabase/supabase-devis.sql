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

-- =====================================================================
-- Lien de signature (devis et contrats) — sans danger si relancée
-- Le client ouvre signer.html?t=<jeton>, relit le document et le signe.
-- =====================================================================
alter table public.quotes add column if not exists sign_token uuid not null default gen_random_uuid();
create unique index if not exists quotes_sign_token_idx on public.quotes (sign_token);
alter table public.quotes add column if not exists signed_at timestamptz;
alter table public.quotes add column if not exists signed_name text;
alter table public.quotes add column if not exists signature_data text;
alter table public.quotes add column if not exists signed_hash text;
alter table public.quotes add column if not exists signed_meta text;

-- Lecture d'UN document par son jeton (le jeton est un identifiant secret, impossible à deviner)
create or replace function public.get_signing_doc(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.quotes;
begin
  select * into r from public.quotes
   where sign_token = p_token and kind in ('devis','contrat') and status not in ('Annulé','Refusé','Annulée');
  if not found then return null; end if;
  return jsonb_build_object('number', r.number, 'kind', r.kind, 'created_at', r.created_at,
    'client_name', r.client_name, 'company', r.company, 'client_email', r.client_email, 'client_address', r.client_address,
    'project', r.project, 'lines', r.lines, 'currency', r.currency, 'rate', r.rate, 'urgent', r.urgent, 'discount', r.discount,
    'delay', r.delay, 'valid_days', r.valid_days, 'terms', r.terms, 'lang', r.lang, 'link_number', r.link_number,
    'signed_at', r.signed_at, 'signed_name', r.signed_name, 'signature_data', r.signature_data);
end $$;

-- Enregistre la signature (une seule fois) : date, nom, dessin, empreinte du contenu signé
create or replace function public.sign_document(p_token uuid, p_name text, p_signature text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare r public.quotes; hdr jsonb; ts timestamptz := now();
begin
  select * into r from public.quotes where sign_token = p_token and kind in ('devis','contrat') for update;
  if not found or r.status in ('Annulé','Refusé') then raise exception 'Document introuvable'; end if;
  if r.signed_at is not null then raise exception 'Document déjà signé'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(p_name) > 120 then raise exception 'Nom invalide'; end if;
  if p_signature is not null and (length(p_signature) > 300000 or p_signature not like 'data:image/png;base64,%') then raise exception 'Signature invalide'; end if;
  if r.kind = 'devis' and now() > r.created_at + make_interval(days => coalesce(r.valid_days, 30)) then raise exception 'Devis expiré'; end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then hdr := null; end;
  update public.quotes set
    signed_at = ts, signed_name = trim(p_name), signature_data = p_signature,
    signed_hash = md5(jsonb_build_object('n', r.number, 'l', r.lines, 'c', r.currency, 'r', r.rate, 'u', r.urgent, 'd', r.discount, 't', r.terms, 'dl', r.delay, 'co', r.company, 'cn', r.client_name)::text),
    signed_meta = left(coalesce(hdr ->> 'x-forwarded-for', '') || ' | ' || coalesce(hdr ->> 'user-agent', ''), 400),
    status = case r.kind when 'contrat' then 'Signé' else 'Accepté' end,
    updated_at = ts
   where id = r.id;
  return ts;
end $$;

grant execute on function public.get_signing_doc(uuid) to anon, authenticated;
grant execute on function public.sign_document(uuid, text, text) to anon, authenticated;

-- Un document signé ne peut plus être modifié (seul le statut peut changer)
create or replace function public.quotes_lock_signed() returns trigger
language plpgsql as $$
begin
  if old.signed_at is not null and (
       new.number is distinct from old.number or new.lines is distinct from old.lines or new.currency is distinct from old.currency
    or new.rate is distinct from old.rate or new.urgent is distinct from old.urgent or new.discount is distinct from old.discount
    or new.terms is distinct from old.terms or new.delay is distinct from old.delay or new.company is distinct from old.company
    or new.client_name is distinct from old.client_name or new.signed_at is distinct from old.signed_at
    or new.signed_name is distinct from old.signed_name or new.signature_data is distinct from old.signature_data) then
    raise exception 'Document signé : non modifiable';
  end if;
  return new;
end $$;
drop trigger if exists quotes_lock_signed_t on public.quotes;
create trigger quotes_lock_signed_t before update on public.quotes for each row execute function public.quotes_lock_signed();

-- =====================================================================
-- Réglages (signature de Gaëlle), signature prestataire, alerte e-mail
-- =====================================================================
create table if not exists public.app_settings (key text primary key, value text);
alter table public.app_settings enable row level security;
drop policy if exists app_settings_admin on public.app_settings;
create policy app_settings_admin on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

alter table public.quotes add column if not exists provider_signed boolean not null default false;

create or replace function public.get_signing_doc(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.quotes;
begin
  select * into r from public.quotes
   where sign_token = p_token and kind in ('devis','contrat') and status not in ('Annulé','Refusé','Annulée');
  if not found then return null; end if;
  return jsonb_build_object('number', r.number, 'kind', r.kind, 'created_at', r.created_at,
    'client_name', r.client_name, 'company', r.company, 'client_email', r.client_email, 'client_address', r.client_address,
    'project', r.project, 'lines', r.lines, 'currency', r.currency, 'rate', r.rate, 'urgent', r.urgent, 'discount', r.discount,
    'delay', r.delay, 'valid_days', r.valid_days, 'terms', r.terms, 'lang', r.lang, 'link_number', r.link_number,
    'signed_at', r.signed_at, 'signed_name', r.signed_name, 'signature_data', r.signature_data,
    'provider_signed', r.provider_signed,
    'provider_signature', case when r.provider_signed and r.kind = 'contrat' then (select value from public.app_settings where key = 'provider_signature') end);
end $$;
grant execute on function public.get_signing_doc(uuid) to anon, authenticated;

-- La signature du prestataire ne change plus une fois le client signé
create or replace function public.quotes_lock_signed() returns trigger
language plpgsql as $$
begin
  if old.signed_at is not null and (
       new.number is distinct from old.number or new.lines is distinct from old.lines or new.currency is distinct from old.currency
    or new.rate is distinct from old.rate or new.urgent is distinct from old.urgent or new.discount is distinct from old.discount
    or new.terms is distinct from old.terms or new.delay is distinct from old.delay or new.company is distinct from old.company
    or new.client_name is distinct from old.client_name or new.signed_at is distinct from old.signed_at
    or new.signed_name is distinct from old.signed_name or new.signature_data is distinct from old.signature_data
    or new.provider_signed is distinct from old.provider_signed) then
    raise exception 'Document signé : non modifiable';
  end if;
  return new;
end $$;

-- Alerte e-mail à Gaëlle (et confirmation au client) quand un document est signé.
-- Utilise la même fonction notify_edge() que le reste du site (déjà configurée avec votre secret).
drop trigger if exists notify_quote_signed on public.quotes;
create trigger notify_quote_signed after update of signed_at on public.quotes
  for each row when (old.signed_at is null and new.signed_at is not null) execute function public.notify_edge();
