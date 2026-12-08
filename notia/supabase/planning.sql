-- Emploi du temps : à exécuter une fois dans Supabase > SQL Editor
create table if not exists public.seances (id text primary key, module_id text not null, data jsonb not null);
alter table public.seances enable row level security;
grant select, insert, update, delete on public.seances to authenticated;

-- Les droits « conventions » et « planning » ne peuvent être accordés ou retirés que par la Direction
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  if ((new.data->'peutConv') is distinct from (old.data->'peutConv') or (new.data->'peutPlan') is distinct from (old.data->'peutPlan')) and public.my_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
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

create or replace function public.can_plan() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutPlan') = 'true')
$$;
grant execute on function public.can_plan() to authenticated;

drop policy if exists seances_select on public.seances;
create policy seances_select on public.seances for select to authenticated using (
  public.my_role() = 'admin' or public.can_plan() or public.teaches(module_id)
  or (public.my_role() = 'apprenant' and public.module_applies(module_id)));
drop policy if exists seances_write on public.seances;
create policy seances_write on public.seances for all to authenticated
  using (public.can_plan()) with check (public.can_plan());
