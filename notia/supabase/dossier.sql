-- Dossier de l'étudiant : à exécuter une fois dans Supabase > SQL Editor
drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs for select to authenticated using (
  public.my_role() = 'admin' or (public.my_role() is not null and (
    aud = 'tous'
    or (aud = 'apprenant' and public.my_role() = 'apprenant')
    or (aud = 'staff' and public.is_staff())
    or (aud = 'formateur' and public.my_role() = 'formateur')
    -- dossier personnel d'un étudiant : lui-même, la direction, le service commercial
    or (aud like 'u:%' and (public.my_role() = 'commercial' or aud = 'u:' || auth.uid()::text)))));
drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs for all to authenticated
  using ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and public.my_role() in ('admin','commercial')))
  with check ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and public.my_role() in ('admin','commercial')));

