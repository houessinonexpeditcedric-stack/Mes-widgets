-- HELORYA SERVICES — VERSION SOUPLE (à lancer à la place de supabase-commandes-verrou.sql, ou après lui).
-- Les deux fichiers sont des variantes : c'est le DERNIER lancé qui s'applique. Sans danger si relancés.
--
--   * Gaëlle PEUT supprimer une commande (bouton « Supprimer la commande » dans l'espace Gaëlle).
--   * Le client PEUT modifier sa demande (description, date souhaitée, entreprise) pendant 24 HEURES après la réservation,
--     et SEULEMENT tant que la commande est « Reçue » (Gaëlle n'a pas envoyé le devis). Dès que l'un des deux n'est plus vrai :
--     plus de modification ; il écrit à Gaëlle dans la discussion.
--   * Gaëlle ne peut pas modifier le texte de la demande du client (client, service, description…) ; elle change le statut, le devis, etc.

-- 1. Suppression par Gaëlle uniquement
drop trigger if exists bookings_no_delete_t on public.bookings;
drop policy if exists bookings_delete_admin on public.bookings;
create policy bookings_delete_admin on public.bookings for delete using (public.is_admin());

-- 2. Le contenu d'une commande ne change que par la fonction ci-dessous (qui lève un drapeau le temps de la mise à jour)
create or replace function public.bookings_lock_core() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('helorya.allow_core', true), '') = '1' then return new; end if;
  if (new.user_id is distinct from old.user_id and new.user_id is not null)
     or new.contact_name is distinct from old.contact_name
     or new.contact_email is distinct from old.contact_email
     or new.contact_whatsapp is distinct from old.contact_whatsapp
     or new.service is distinct from old.service
     or new.description is distinct from old.description
     or new.wanted_date is distinct from old.wanted_date
     or new.company is distinct from old.company
     or new.referral_code is distinct from old.referral_code
     or new.created_at is distinct from old.created_at then
    raise exception 'La commande ne peut pas être modifiée : seuls le statut, le devis, le paiement et les messages évoluent.';
  end if;
  return new;
end $$;
drop trigger if exists bookings_lock_core_t on public.bookings;
create trigger bookings_lock_core_t before update on public.bookings
  for each row execute function public.bookings_lock_core();

-- 3. Le client modifie SA demande : 24 h maximum ET statut « Reçue »
create or replace function public.client_edit_booking(p_booking uuid, p_description text, p_wanted_date date, p_company text)
returns text
language plpgsql security definer set search_path = public as $$
declare b public.bookings; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Connexion requise'; end if;
  select * into b from public.bookings where id = p_booking and user_id = uid;
  if not found then raise exception 'Réservation introuvable'; end if;
  if b.status <> 'Reçue' or b.created_at < now() - interval '24 hours' then
    raise exception 'La modification n''est plus possible (24 h écoulées ou devis déjà envoyé) : écrivez à Gaëlle dans la discussion pour demander un changement.';
  end if;
  if length(trim(coalesce(p_description, ''))) < 5 or length(p_description) > 4000 then raise exception 'Description trop courte ou trop longue'; end if;
  perform set_config('helorya.allow_core', '1', true);
  update public.bookings set description = trim(p_description), wanted_date = p_wanted_date, company = nullif(left(trim(coalesce(p_company, '')), 120), '')
   where id = b.id;
  insert into public.booking_messages(booking_id, author, body)
    values (b.id, 'client', 'J''ai modifié ma demande : ' || left(trim(p_description), 600));
  return 'Votre demande a été mise à jour.';
end $$;
revoke all on function public.client_edit_booking(uuid, text, date, text) from public, anon;
grant execute on function public.client_edit_booking(uuid, text, date, text) to authenticated;
