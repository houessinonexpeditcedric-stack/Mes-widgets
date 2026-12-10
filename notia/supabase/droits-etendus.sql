-- Droits étendus : la Direction peut déléguer « presque tous » ses droits à une personne du personnel
-- (RH, commercial, enseignant, autre). La personne agit alors comme la Direction, SAUF pour :
--   les paramètres de l'école (hors cachet et signature), la clôture d'année (archives),
--   les droits accordés aux autres, et les comptes de la Direction (création, modification, mot de passe).
-- À exécuter une fois dans Supabase (SQL Editor). Sans danger si exécuté plusieurs fois.

-- Rôle réel de la personne connectée (sans délégation)
create or replace function public.real_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() and statut = 'actif' $$;
grant execute on function public.real_role() to authenticated;

-- Rôle « effectif » : une personne déléguée est traitée comme la Direction par toutes les règles existantes
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select case when role in ('rh','commercial','formateur','autre') and (data->>'deleg') = 'true' then 'admin' else role end
   from public.profiles where id = auth.uid() and statut = 'actif' $$;

-- Un délégué ne gère jamais un compte de la Direction (seule la vraie Direction le peut)
create or replace function public.can_manage(target text) returns boolean
language sql stable security definer set search_path = public as
$$ select case public.my_role()
     when 'admin' then (target <> 'admin' or public.real_role() = 'admin')
     when 'rh' then target in ('rh','commercial','formateur','autre')
     when 'commercial' then target = 'apprenant'
     else false end $$;

-- Les droits (conventions, planning, signature, délégation) ne sont accordés que par la vraie Direction
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance','avatar','avatarSkip','photo'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  if ((new.data->'peutConv') is distinct from (old.data->'peutConv') or (new.data->'peutPlan') is distinct from (old.data->'peutPlan') or (new.data->'peutSign') is distinct from (old.data->'peutSign') or (new.data->'deleg') is distinct from (old.data->'deleg')) and public.real_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
  if new.id <> old.id or new.email <> old.email then raise exception 'Modification interdite'; end if;
  if public.can_manage(old.role) then
    if not public.can_manage(new.role) then raise exception 'Rôle non autorisé'; end if;
    return new;
  end if;
  if old.id = auth.uid() then
    if new.role <> old.role or new.statut <> old.statut or (new.data - keep) is distinct from (old.data - keep) then
      raise exception 'Modification interdite';
    end if;
    return new;
  end if;
  raise exception 'Modification interdite';
end $$;

-- Paramètres de l'école : vraie Direction ; le cachet et la signature restent accessibles à qui a le droit
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated
  using (public.real_role() = 'admin' or (key = 'signature' and public.can_sign()))
  with check (public.real_role() = 'admin' or (key = 'signature' and public.can_sign()));

-- Clôture d'année (archives) : vraie Direction seulement
drop policy if exists archive_write on public.archive_rows;
create policy archive_write on public.archive_rows for all to authenticated
  using (public.real_role() = 'admin') with check (public.real_role() = 'admin');
