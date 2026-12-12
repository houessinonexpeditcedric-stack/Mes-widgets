-- Signature dessinée à la main lors de la signature de présence.
-- À exécuter UNE FOIS dans Supabase > SQL Editor (après presence.sql). Sans danger si relancé.
-- Tant que ce script n'est pas exécuté, l'application fonctionne comme avant : la présence est enregistrée,
-- mais l'image de la signature n'est pas conservée.

alter table public.emargements add column if not exists sig text;

drop function if exists public.sign_presence(text);
create or replace function public.sign_presence(p_appel text, p_sig text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a record; me_role text := public.my_role(); nm text; s text := null;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  if me_role = 'apprenant' then
    if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  elsif me_role = 'formateur' then
    if not public.teaches(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  else raise exception 'Action non autorisée'; end if;
  -- on n'accepte qu'une petite image PNG (la signature), jamais autre chose
  if p_sig is not null and p_sig like 'data:image/png;base64,%' and length(p_sig) <= 120000 then s := p_sig; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.emargements(appel_id, user_id, role, nom, sig) values (p_appel, auth.uid(), me_role, nm, s) on conflict do nothing;
end $$;

revoke all on function public.sign_presence(text, text) from public, anon;
grant execute on function public.sign_presence(text, text) to authenticated;
