-- Cachet et signature : la Direction peut autoriser d'autres personnes (RH, commercial, autre) à les changer.
-- À exécuter une fois dans Supabase > SQL Editor (base déjà installée).

-- 1. Qui peut changer le cachet et la signature : la Direction, ou une personne autorisée par la Direction
create or replace function public.can_sign() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutSign') = 'true')
$$;
grant execute on function public.can_sign() to authenticated;

-- 2. Les réglages restent réservés à la Direction, sauf la ligne « signature »
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated
  using (public.my_role() = 'admin' or (key = 'signature' and public.can_sign()))
  with check (public.my_role() = 'admin' or (key = 'signature' and public.can_sign()));

-- 3. Seule la Direction peut accorder ou retirer ce droit (comme « conventions » et « planning »)
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance','avatar','avatarSkip','photo'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  if ((new.data->'peutConv') is distinct from (old.data->'peutConv') or (new.data->'peutPlan') is distinct from (old.data->'peutPlan') or (new.data->'peutSign') is distinct from (old.data->'peutSign')) and public.my_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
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
