-- Codes d'inscription : date limite de validité et usage unique. À exécuter une fois dans Supabase > SQL Editor
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare md jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        r text; st text := 'en_attente'; d jsonb; s jsonb; c record; cd text;
begin
  if md ? 'skip_profile' then return new; end if;
  d := jsonb_build_object('prenom', coalesce(md->>'prenom',''), 'nomfam', coalesce(md->>'nomfam',''),
         'nom', coalesce(md->>'nom', new.email), 'fonction', coalesce(md->>'fonction',''), 'valide', false);
  -- Tout premier compte : Direction, actif
  if not exists (select 1 from public.profiles) then
    insert into public.profiles(id, email, role, statut, data)
    values (new.id, new.email, 'admin', 'actif', d || jsonb_build_object('fonction', coalesce(nullif(md->>'fonction',''),'Direction'), 'service', 'Direction'));
    return new;
  end if;
  r := case when md->>'demande' in ('apprenant','formateur','commercial','autre') then md->>'demande' else 'apprenant' end;
  d := d || jsonb_build_object('demande', r);
  select data into s from public.settings where key = 'main';
  if r = 'apprenant' then
    cd := upper(trim(coalesce(md->>'code','')));
    if cd <> '' then
      select * into c from public.codes where code = cd for update;
      if not found or not coalesce((c.data->>'actif')::boolean, false)
         or (coalesce((c.data->>'max')::int, 0) > 0 and coalesce((c.data->>'uses')::int, 0) >= (c.data->>'max')::int)
         or (coalesce(c.data->>'exp','') <> '' and (c.data->>'exp') < to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')) then
        raise exception 'CODE_INVALIDE';
      end if;
      d := d || jsonb_build_object('groupe', coalesce(c.data->>'formation',''), 'annee', coalesce(c.data->>'annee',''),
                                   'mode', coalesce(c.data->>'mode',''), 'codeId', c.id);
      update public.codes set data = jsonb_set(data, '{uses}', to_jsonb(coalesce((data->>'uses')::int, 0) + 1)) where id = c.id;
      if coalesce((s->>'autoCode')::boolean, false) then st := 'actif'; end if;
    elsif coalesce((s->>'codeRequis')::boolean, true) then
      raise exception 'CODE_REQUIS';
    else
      d := d || jsonb_build_object('groupe', coalesce(md->>'groupe',''), 'annee', coalesce(md->>'annee',''), 'mode', coalesce(md->>'mode',''));
    end if;
  end if;
  insert into public.profiles(id, email, role, statut, data) values (new.id, new.email, r, st, d);
  return new;
end $$;

create or replace function public.check_code(p_code text) returns jsonb
language sql stable security definer set search_path = public as
$$ select jsonb_build_object('formation', data->>'formation', 'annee', data->>'annee', 'mode', coalesce(data->>'mode',''))
   from public.codes
   where code = upper(trim(p_code)) and coalesce((data->>'actif')::boolean, false)
     and (coalesce((data->>'max')::int, 0) = 0 or coalesce((data->>'uses')::int, 0) < (data->>'max')::int)
     and (coalesce(data->>'exp','') = '' or (data->>'exp') >= to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')) $$;
grant execute on function public.check_code(text) to anon, authenticated;
