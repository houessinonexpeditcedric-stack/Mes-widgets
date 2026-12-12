-- Excellentia Campus : double authentification OBLIGATOIRE pour le personnel
-- À exécuter UNE fois dans Supabase > SQL Editor, APRÈS mfa-serveur.sql (et seulement quand la nouvelle version du site est en ligne).
--
-- Règle : tout compte qui n'est pas « apprenant » (Direction, RH, commercial, formateur, autre) DOIT avoir activé
-- la double authentification. Tant qu'elle n'est pas activée, le serveur ne donne aucun accès aux données :
-- le site affiche alors, juste après le mot de passe, l'écran d'activation (QR code), puis tout fonctionne.
-- Les étudiants (« apprenant ») restent facultatifs, comme avant.
--
-- Retour en arrière si besoin : ré-exécuter mfa-serveur.sql (il remet la règle « facultative » pour tout le monde).
-- Téléphone perdu : Supabase > Authentication > Users > l'utilisateur > « Remove MFA factors » ; la personne
-- se reconnecte avec son mot de passe et réactive la double authentification sur le nouveau téléphone.

create or replace function public.mfa_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif' and role <> 'apprenant') $$;

-- Le site demande « dois-je activer la double authentification ? » (réponse possible même sans le code)
create or replace function public.mfa_required() returns boolean
language sql stable security definer set search_path = public, auth as
$$ select public.mfa_staff() and not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') $$;
grant execute on function public.mfa_required() to authenticated;
revoke execute on function public.mfa_required() from anon;
revoke execute on function public.mfa_staff() from anon, authenticated;

create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as
$$ select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
       or (not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') and not public.mfa_staff()) $$;
grant execute on function public.mfa_ok() to authenticated, anon;
