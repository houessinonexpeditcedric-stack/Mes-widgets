-- HELORYA SERVICES : parcours de commande automatique
-- Reçue -> Devis envoyé -> (client approuve) À payer -> (Gaëlle confirme le paiement) En cours -> Livrée -> (client valide) Terminée
-- À coller dans Supabase > SQL Editor > Run. Sans danger si exécuté plusieurs fois.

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
    update public.bookings set status = 'À payer' where id = b.id;
    txt := 'Devis approuvé. Je procède au paiement.';
  elsif p_action = 'paid' and b.status = 'À payer' then
    txt := 'J''ai effectué le paiement.' || case when coalesce(length(trim(p_note)),0) > 0 then ' Référence : ' || left(trim(p_note), 200) else '' end;
  elsif p_action = 'validate' and b.status = 'Livrée' then
    update public.bookings set status = 'Terminée' where id = b.id;
    txt := 'Livraison validée. Merci !';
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
