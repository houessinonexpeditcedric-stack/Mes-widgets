-- HELORYA SERVICES — script Supabase. À coller dans SQL Editor puis « Run ».
-- AVANT de lancer : remplacez l'e-mail administrateur ci-dessous (ligne is_admin) si besoin.

create extension if not exists pgcrypto;

-- ===== Profils clients =====
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, whatsapp text, email text,
  referral_code text unique,
  created_at timestamptz default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'email','') = 'jasminelawson489@gmail.com'
     and coalesce((auth.jwt() ->> 'email_verified')::boolean, true)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, whatsapp, email, referral_code)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'whatsapp', new.email,
          upper(substr(encode(gen_random_bytes(6),'hex'),1,6)));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Réservations =====
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  contact_name text not null, contact_email text, contact_whatsapp text,
  service text not null, price text,
  description text not null, wanted_date date,
  delivery_mode text default 'site',
  referral_code text,
  status text not null default 'Reçue' check (status in ('Reçue','Devis envoyé','En cours','Livrée','Annulée')),
  admin_message text,
  created_at timestamptz default now()
);
create index if not exists bookings_user_idx on public.bookings(user_id);
-- mise à jour d'un projet existant : tout se passe sur le site, plus de WhatsApp
alter table public.bookings drop constraint if exists bookings_delivery_mode_check;
alter table public.bookings alter column delivery_mode set default 'site';
update public.bookings set delivery_mode = 'site' where delivery_mode in ('whatsapp','email');

-- Échanges client <-> Gaëlle, sous chaque réservation
create table if not exists public.booking_messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  author text not null check (author in ('client','admin')),
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz default now()
);
create index if not exists bmsg_booking_idx on public.booking_messages(booking_id);

create table if not exists public.booking_files (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  kind text not null check (kind in ('upload','delivery')),
  path text not null, file_name text not null,
  created_at timestamptz default now()
);

create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, percent int not null check (percent between 1 and 100),
  applies_to text default 'Tous les services', ends_on date, active boolean default true
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text, body text not null,
  created_at timestamptz default now()
);

-- Un client peut joindre des fichiers seulement à sa réservation créée il y a moins d'une heure.
create or replace function public.can_upload(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bookings b where b.id = bid
    and b.created_at > now() - interval '1 hour'
    and b.user_id = auth.uid())
$$;

-- ===== Sécurité (RLS) =====
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_files enable row level security;
alter table public.discount_codes enable row level security;
alter table public.messages enable row level security;
alter table public.booking_messages enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists bookings_insert on public.bookings;
create policy bookings_insert on public.bookings for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists bookings_update_admin on public.bookings;
create policy bookings_update_admin on public.bookings for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists bfiles_select on public.booking_files;
create policy bfiles_select on public.booking_files for select using (
  public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid()));
drop policy if exists bfiles_insert on public.booking_files;
create policy bfiles_insert on public.booking_files for insert to authenticated with check (
  public.is_admin() or (kind = 'upload' and public.can_upload(booking_id)));

drop policy if exists bmsg_select on public.booking_messages;
create policy bmsg_select on public.booking_messages for select using (
  public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid()));
drop policy if exists bmsg_insert on public.booking_messages;
create policy bmsg_insert on public.booking_messages for insert to authenticated with check (
  (author = 'admin' and public.is_admin()) or
  (author = 'client' and exists (select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid())));

drop policy if exists codes_admin on public.discount_codes;
create policy codes_admin on public.discount_codes for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to anon, authenticated with check (true);
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select using (public.is_admin());

-- ===== Stockage privé =====
insert into storage.buckets (id, name, public, file_size_limit)
values ('files','files', false, 10485760) on conflict (id) do update set public = false;

drop policy if exists files_insert on storage.objects;
create policy files_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'files' and (public.is_admin() or
    ((storage.foldername(name))[2] = 'upload' and public.can_upload(((storage.foldername(name))[1])::uuid))));
drop policy if exists files_select on storage.objects;
create policy files_select on storage.objects for select using (
  bucket_id = 'files' and (public.is_admin() or exists (
    select 1 from public.bookings b where b.id::text = (storage.foldername(name))[1] and b.user_id = auth.uid())));
drop policy if exists files_admin_write on storage.objects;
create policy files_admin_write on storage.objects for all using (bucket_id='files' and public.is_admin()) with check (bucket_id='files' and public.is_admin());

-- Chemin des fichiers : <id réservation>/upload/<fichier>  ou  <id réservation>/delivery/<fichier>
-- Confirmation par e-mail : Authentication > Providers > Email > « Confirm email » activé.
