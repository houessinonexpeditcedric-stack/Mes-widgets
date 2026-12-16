-- Excellentia Campus : questionnaire de satisfaction détaillé (suite de qualite.sql)
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Ajoute les réponses détaillées (une note de 1 à 5 par critère + « je recommande ») aux avis des étudiants.
-- Exécuter d'abord qualite.sql si ce n'est pas déjà fait.

alter table public.retours add column if not exists reponses jsonb;

drop function if exists public.submit_retour(text, text, int, text);

create or replace function public.submit_retour(p_type text, p_module text default null, p_note int default null,
  p_texte text default '', p_reponses jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare nm text; t text := left(coalesce(trim(p_texte), ''), 1000); n int := p_note; k text; v jsonb; s numeric := 0; c int := 0;
begin
  if public.my_role() is distinct from 'apprenant' then raise exception 'Action non autorisée'; end if;
  if p_type not in ('avis', 'reclamation') then raise exception 'Type inconnu'; end if;
  if p_type = 'avis' and p_reponses is not null then
    if jsonb_typeof(p_reponses) <> 'object' or length(p_reponses::text) > 3000 then raise exception 'Réponses invalides'; end if;
    for k, v in select * from jsonb_each(p_reponses) loop
      if k = 'reco' then
        if jsonb_typeof(v) <> 'boolean' then raise exception 'Réponses invalides'; end if;
      else
        if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric not between 1 and 5 then raise exception 'Chaque critère se note de 1 à 5'; end if;
        s := s + (v #>> '{}')::numeric; c := c + 1;
      end if;
    end loop;
    if c > 0 then n := round(s / c); end if;
  else
    p_reponses := null;
  end if;
  if p_type = 'avis' and (n is null or n < 1 or n > 5) then raise exception 'Choisissez une note de 1 à 5'; end if;
  if p_type = 'reclamation' and t = '' then raise exception 'Expliquez votre réclamation'; end if;
  if (select count(*) from public.retours where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de messages envoyés, réessayez plus tard'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  if p_type = 'avis' then
    insert into public.retours(user_id, user_nom, type, module_id, note, texte, reponses)
    values (auth.uid(), nm, 'avis', nullif(p_module, ''), n, t, p_reponses)
    on conflict (user_id, coalesce(module_id, '')) where type = 'avis'
    do update set note = excluded.note, texte = excluded.texte, reponses = excluded.reponses, created_at = now();
  else
    insert into public.retours(user_id, user_nom, type, texte) values (auth.uid(), nm, 'reclamation', t);
  end if;
end $$;

grant execute on function public.submit_retour(text, text, int, text, jsonb) to authenticated;
