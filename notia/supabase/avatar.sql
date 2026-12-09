-- Avatar et photo de profil : autorise chacun à modifier son propre avatar et sa photo. À exécuter une fois dans Supabase > SQL Editor
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance','avatar','avatarSkip','photo'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  -- le droit « conventions » ne peut être accordé ou retiré que par la Direction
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
