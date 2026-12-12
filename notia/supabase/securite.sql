-- Excellentia Campus : sécurité renforcée (à exécuter UNE fois dans Supabase > SQL Editor)
-- Le serveur refuse désormais les mots de passe faibles posés par l'administration
-- (avant : 6 caractères suffisaient côté serveur ; le site en exigeait déjà 10).

create or replace function public.admin_create_user(p_email text, p_password text, p_role text, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare nid uuid := gen_random_uuid(); em text := lower(trim(p_email));
begin
  if not public.can_manage(p_role) then raise exception 'Action non autorisée'; end if;
  if (length(coalesce(p_password,'')) < 10 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]' or p_password !~ '[^A-Za-z0-9]') then raise exception 'Mot de passe trop faible : 10 caractères minimum, avec lettre, chiffre et caractère spécial'; end if;
  if exists (select 1 from auth.users where lower(email) = em) then raise exception 'EMAIL_UTILISE'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
     raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
     confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
     phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', nid, 'authenticated', 'authenticated', em, crypt(p_password, gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"skip_profile":true}'::jsonb, now(), now(),
     '', '', '', '', '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (nid::text, nid, jsonb_build_object('sub', nid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  insert into public.profiles(id, email, role, statut, data)
  values (nid, em, p_role, 'actif', coalesce(p_data,'{}'::jsonb) || jsonb_build_object('valide', false));
  return nid;
end $$;

create or replace function public.admin_set_password(p_user uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions, auth as $$
declare tr text;
begin
  select role into tr from public.profiles where id = p_user;
  if tr is null or not public.can_manage(tr) then raise exception 'Action non autorisée'; end if;
  if (length(coalesce(p_password,'')) < 10 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]' or p_password !~ '[^A-Za-z0-9]') then raise exception 'Mot de passe trop faible : 10 caractères minimum, avec lettre, chiffre et caractère spécial'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() where id = p_user;
end $$;

grant execute on function public.admin_create_user(text, text, text, jsonb) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
