-- Droit « générer les conventions » : à exécuter une fois dans Supabase > SQL Editor
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  -- le droit « conventions » ne peut être accordé ou retiré que par la Direction
  if (new.data->'peutConv') is distinct from (old.data->'peutConv') and public.my_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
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

-- Droit de générer les conventions : Direction, ou personne autorisée par la Direction (RH, commercial, autre)
create or replace function public.can_conv() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutConv') = 'true')
$$;
grant execute on function public.can_conv() to authenticated;

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs for select to authenticated using (
  public.my_role() = 'admin' or (public.my_role() is not null and (
    aud = 'tous'
    or (aud = 'apprenant' and public.my_role() = 'apprenant')
    or (aud = 'staff' and public.is_staff())
    or (aud = 'formateur' and public.my_role() = 'formateur')
    -- dossier personnel d'un étudiant : lui-même, la direction, le commercial, les personnes autorisées
    or (aud like 'u:%' and (public.my_role() = 'commercial' or public.can_conv() or aud = 'u:' || auth.uid()::text)))));
drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs for all to authenticated
  using ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and (public.my_role() in ('admin','commercial') or public.can_conv())))
  with check ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and (public.my_role() in ('admin','commercial') or public.can_conv())));

