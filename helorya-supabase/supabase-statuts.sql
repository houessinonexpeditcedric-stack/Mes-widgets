-- HELORYA SERVICES : parcours de commande automatique
-- Paiement AVANT : Reçue -> Devis envoyé -> (client approuve) À payer -> (Gaëlle confirme) En cours -> Livrée -> (client valide) Terminée
-- Paiement APRÈS (entreprises, sur facture) : Reçue -> Devis envoyé -> (approuve) En cours -> Livrée -> (valide) À payer -> (Gaëlle confirme) Terminée
-- À coller dans Supabase > SQL Editor > Run. Sans danger si exécuté plusieurs fois.

alter table public.bookings add column if not exists company text;
alter table public.bookings add column if not exists quote_amount text;
alter table public.bookings add column if not exists quote_delay text;
alter table public.bookings add column if not exists payment_terms text not null default 'avant';
alter table public.bookings add column if not exists pay_days int default 15;
alter table public.bookings add column if not exists deposit_paid boolean not null default false;
alter table public.bookings add column if not exists pay_link text;
alter table public.bookings drop constraint if exists bookings_terms_check;
alter table public.bookings add constraint bookings_terms_check check (payment_terms in ('avant','apres','acompte'));

-- Un client ne peut pas choisir lui-même le statut ni les conditions de paiement.
create or replace function public.bookings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := 'Reçue'; new.payment_terms := 'avant';
    new.quote_amount := null; new.quote_delay := null; new.pay_days := 15; new.deposit_paid := false; new.pay_link := null;
  end if;
  return new;
end $$;
drop trigger if exists bookings_guard on public.bookings;
create trigger bookings_guard before insert on public.bookings for each row execute function public.bookings_guard();

alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('Reçue','Devis envoyé','À payer','En cours','Livrée','Terminée','Annulée'));

-- Le client ne peut pas modifier sa réservation lui-même : cette fonction n'autorise
-- que trois actions précises, sur SES réservations, dans le bon ordre.
create or replace function public.client_action(p_booking uuid, p_action text, p_note text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare b public.bookings; uid uuid := auth.uid(); txt text;
begin
  if uid is null then raise exception 'Connexion requise'; end if;
  select * into b from public.bookings where id = p_booking and user_id = uid;
  if not found then raise exception 'Réservation introuvable'; end if;

  if p_action = 'approve' and b.status = 'Devis envoyé' then
    if b.payment_terms = 'apres' then
      update public.bookings set status = 'En cours' where id = b.id;
      txt := 'Devis approuvé. Vous pouvez commencer ; le règlement se fera sur facture après la livraison.';
    else
      update public.bookings set status = 'À payer' where id = b.id;
      txt := 'Devis approuvé. Je procède au paiement.';
    end if;
  elsif p_action = 'paid' and b.status = 'À payer' then
    txt := 'J''ai effectué le paiement.' || case when coalesce(length(trim(p_note)),0) > 0 then ' Référence : ' || left(trim(p_note), 200) else '' end;
  elsif p_action = 'validate' and b.status = 'Livrée' then
    if b.payment_terms in ('apres','acompte') then
      update public.bookings set status = 'À payer' where id = b.id;
      txt := case when b.payment_terms = 'acompte' then 'Livraison validée. Merci ! Je procède au règlement du solde.' else 'Livraison validée. Merci ! Je procède au règlement de la facture.' end;
    else
      update public.bookings set status = 'Terminée' where id = b.id;
      txt := 'Livraison validée. Merci !';
    end if;
  elsif p_action = 'revision' and b.status = 'Livrée' and coalesce(length(trim(p_note)),0) > 2 then
    update public.bookings set status = 'En cours' where id = b.id;
    txt := 'Demande de retouche : ' || left(trim(p_note), 2500);
  else
    raise exception 'Action impossible pour le statut actuel (%)', b.status;
  end if;

  insert into public.booking_messages(booking_id, author, body) values (b.id, 'client', txt);
  return txt;
end $$;
revoke all on function public.client_action(uuid, text, text) from public, anon;
grant execute on function public.client_action(uuid, text, text) to authenticated;

-- Les clients peuvent ajouter des fichiers (logo, photos, bon de commande…) tant que la commande n'est pas terminée ou annulée.
create or replace function public.can_upload(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bookings b where b.id = bid
    and b.user_id = auth.uid()
    and b.status not in ('Terminée','Annulée'))
  and (select count(*) from public.booking_files f where f.booking_id = bid and f.kind = 'upload') < 30
$$;

-- Devis fait sur un autre logiciel : Gaëlle peut joindre le PDF au devis.
alter table public.booking_files drop constraint if exists booking_files_kind_check;
alter table public.booking_files add constraint booking_files_kind_check check (kind in ('upload','delivery','quote'));
