-- HELORYA SERVICES — VERSION STRICTE : une commande ne peut ni être supprimée ni être modifiée dans son contenu.
-- Variante de supabase-commandes-souple.sql : c'est le DERNIER des deux fichiers lancé qui s'applique.
-- À lancer dans Supabase > SQL Editor. Sans danger si relancé.
--
-- Ce qui reste possible (c'est le fonctionnement normal) :
--   * Gaëlle change le statut, le devis, le délai, les modalités et le lien de paiement, et envoie des messages ;
--   * le client approuve, déclare un paiement, valide ou demande une retouche (via le site).
-- Ce qui devient impossible, pour tout le monde depuis le site : supprimer une commande,
-- ou changer le client, le service, la description, la date souhaitée, l'entreprise, les codes saisis.

create or replace function public.bookings_lock_core() returns trigger
language plpgsql as $$
begin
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
drop policy if exists bookings_delete_admin on public.bookings;
drop trigger if exists bookings_lock_core_t on public.bookings;
create trigger bookings_lock_core_t before update on public.bookings
  for each row execute function public.bookings_lock_core();

create or replace function public.bookings_no_delete() returns trigger
language plpgsql as $$
begin
  -- l'éditeur SQL de Supabase (rôle postgres) garde la main, par exemple pour effacer des commandes de test
  if current_user in ('postgres', 'supabase_admin', 'service_role') then return old; end if;
  raise exception 'Une commande ne peut pas être supprimée : passez-la à « Annulée ».';
end $$;
drop trigger if exists bookings_no_delete_t on public.bookings;
create trigger bookings_no_delete_t before delete on public.bookings
  for each row execute function public.bookings_no_delete();

-- (Facultatif) Pour effacer les commandes de TEST dans l'éditeur SQL, avec l'e-mail du compte de test :
--   delete from public.bookings where contact_email = 'ADRESSE-DU-COMPTE-DE-TEST';
