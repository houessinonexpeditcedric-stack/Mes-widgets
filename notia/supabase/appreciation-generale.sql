-- Appréciation générale des étudiants, écrite par les enseignants (en plus des appréciations par module).
-- À exécuter une fois dans Supabase > SQL Editor. Sans danger si on le rejoue.

-- Un enseignant a-t-il au moins un module qui concerne cet étudiant (année et formation) ? (appréciation générale)
create or replace function public.teaches_student(aid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select public.my_role() = 'formateur' and exists (
     select 1 from public.modules m, public.profiles p
     where m.formateur_id = auth.uid() and p.id = aid and p.role = 'apprenant'
       and (coalesce(m.data->>'annee','') = '' or coalesce(p.data->>'annee','') = '' or m.data->>'annee' = p.data->>'annee')
       and (jsonb_array_length(coalesce(m.data->'formations','[]'::jsonb)) = 0
            or coalesce(p.data->>'groupe','') = ''
            or (m.data->'formations') ? (p.data->>'groupe'))) $$;

-- Appréciations (par module, et « générale » : module_id = '_general', écrite par les enseignants qui ont l'étudiant)
drop policy if exists apps_select on public.apps;
create policy apps_select on public.apps for select to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or apprenant_id = auth.uid()
         or (module_id = '_general' and public.teaches_student(apprenant_id)));
drop policy if exists apps_write on public.apps;
create policy apps_write on public.apps for all to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or (module_id = '_general' and public.teaches_student(apprenant_id)))
  with check (public.my_role() = 'admin' or public.teaches(module_id) or (module_id = '_general' and public.teaches_student(apprenant_id)));
