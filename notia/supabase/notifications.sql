-- Notifications et messagerie interne.
-- À exécuter une fois dans Supabase > SQL Editor.
-- Principe : les notifications sont créées PAR LE SERVEUR (déclencheurs) et les messages passent par la fonction
-- send_message : aucune personne ne peut fabriquer une notification ni se faire passer pour une autre.

create table if not exists public.inbox (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null,
  kind text not null,                       -- message | sent | doc | note | releve | planning | cours | inscription
  ref text not null default '',             -- regroupe les notifications de même sujet (ex. un module)
  lu boolean not null default false,
  n int not null default 1,                 -- nombre d'événements regroupés
  data jsonb not null default '{}'::jsonb,  -- titre, texte, lien, sujet, corps, thread, de, deNom, deRole, a
  created_at timestamptz not null default now()
);
create index if not exists inbox_user_idx on public.inbox (user_id, created_at desc);
alter table public.inbox enable row level security;

grant select, update, delete on public.inbox to authenticated;
-- Aucun droit d'insertion direct : tout passe par les fonctions ci-dessous.
drop policy if exists inbox_select on public.inbox;
create policy inbox_select on public.inbox for select to authenticated using (user_id = auth.uid());
drop policy if exists inbox_update on public.inbox;
create policy inbox_update on public.inbox for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists inbox_delete on public.inbox;
create policy inbox_delete on public.inbox for delete to authenticated using (user_id = auth.uid());

-- Seul l'état « lu » est modifiable par la personne
create or replace function public.inbox_guard() returns trigger
language plpgsql as $$
begin
  -- les fonctions du serveur (déclencheurs) ont tous les droits ; une personne connectée ne peut changer que « lu »
  if current_user not in ('authenticated','anon') then return new; end if;
  if new.user_id <> old.user_id or new.kind <> old.kind or new.ref <> old.ref or new.n <> old.n
     or new.data is distinct from old.data or new.created_at <> old.created_at then
    raise exception 'Modification interdite';
  end if;
  return new;
end $$;
drop trigger if exists inbox_guard on public.inbox;
create trigger inbox_guard before update on public.inbox for each row execute function public.inbox_guard();

-- ---------- Fonctions internes (non appelables par l'application) ----------

-- Un module concerne-t-il cet étudiant ? (même règle que module_applies, mais pour un profil donné)
create or replace function public.applies_to(mdata jsonb, pdata jsonb) returns boolean
language sql immutable as $$
  select (coalesce(mdata->>'annee','') = '' or coalesce(pdata->>'annee','') = '' or mdata->>'annee' = pdata->>'annee')
     and (jsonb_array_length(coalesce(mdata->'formations','[]'::jsonb)) = 0
          or coalesce(pdata->>'groupe','') = ''
          or (mdata->'formations') ? (pdata->>'groupe')) $$;

-- Crée (ou regroupe) une notification. Ne notifie jamais la personne qui agit.
create or replace function public.notify_user(p_user uuid, p_kind text, p_ref text, p_titre text, p_texte text, p_lien text) returns void
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if p_user is null or p_user = auth.uid() then return; end if;
  if not exists (select 1 from public.profiles where id = p_user and statut = 'actif') then return; end if;
  select id into k from public.inbox
   where user_id = p_user and kind = p_kind and ref = p_ref and lu = false order by created_at desc limit 1;
  if k is not null then
    update public.inbox set n = n + 1, created_at = now(), data = data || jsonb_build_object('titre', p_titre, 'texte', p_texte) where id = k;
  else
    insert into public.inbox(user_id, kind, ref, data)
    values (p_user, p_kind, p_ref, jsonb_build_object('titre', p_titre, 'texte', p_texte, 'lien', p_lien));
  end if;
end $$;
revoke all on function public.notify_user(uuid, text, text, text, text, text) from public, anon, authenticated;

-- ---------- Déclencheurs : ce qui est nouveau pour chacun ----------

-- Document ajouté : selon le public visé
create or replace function public.tg_notify_doc() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; t text := coalesce(new.data->>'nom', 'Document');
begin
  if new.aud like 'u:%' then
    perform public.notify_user(substr(new.aud, 3)::uuid, 'doc', 'dossier', 'Document ajouté à votre dossier', t, 'docs');
  else
    for r in select id from public.profiles where statut = 'actif' and (
        new.aud = 'tous'
        or (new.aud = 'apprenant' and role = 'apprenant')
        or (new.aud = 'staff' and role in ('admin','rh','commercial','formateur','autre'))
        or (new.aud = 'formateur' and role = 'formateur')) loop
      perform public.notify_user(r.id, 'doc', 'docs', 'Nouveau document', t, 'docs');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists notify_doc on public.docs;
create trigger notify_doc after insert on public.docs for each row execute function public.tg_notify_doc();

-- Note publiée : l'étudiant est prévenu
create or replace function public.tg_notify_eval() returns trigger
language plpgsql security definer set search_path = public as $$
declare mn text;
begin
  if new.pub and (tg_op = 'INSERT' or not old.pub) then
    select data->>'nom' into mn from public.modules where id = new.module_id;
    perform public.notify_user(new.apprenant_id, 'note', new.module_id, 'Nouvelle note', coalesce(mn, 'Module'), 'notes');
  end if;
  return new;
end $$;
drop trigger if exists notify_eval on public.evals;
create trigger notify_eval after insert or update on public.evals for each row execute function public.tg_notify_eval();

-- Relevé validé ; nouvelle demande d'inscription
create or replace function public.tg_notify_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'UPDATE' then
    if new.role = 'apprenant' and (new.data->>'valide') = 'true' and coalesce(old.data->>'valide', 'false') <> 'true' then
      perform public.notify_user(new.id, 'releve', 'releve', 'Relevé de notes validé', 'Votre relevé est disponible.', 'releve');
    end if;
  elsif new.statut = 'en_attente' then
    for r in select id from public.profiles where statut = 'actif' and (role = 'admin' or (role = 'commercial' and new.role = 'apprenant')) loop
      perform public.notify_user(r.id, 'inscription', 'inscription', 'Demande d''inscription', coalesce(new.data->>'nom', new.email), 'users');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists notify_profile on public.profiles;
create trigger notify_profile after insert or update on public.profiles for each row execute function public.tg_notify_profile();

-- Séance ajoutée, déplacée ou annulée : étudiants concernés et enseignant du module
create or replace function public.tg_notify_seance() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; r record; t text; txt text;
begin
  select * into m from public.modules where id = new.module_id;
  if not found then return new; end if;
  if tg_op = 'UPDATE' and new.data = old.data and new.module_id = old.module_id then return new; end if;
  t := case when coalesce((new.data->>'annule')::boolean, false) then 'Séance annulée' else 'Emploi du temps modifié' end;
  txt := coalesce(m.data->>'nom', 'Module') || coalesce(' · ' || nullif(new.data->>'date', ''), '');
  for r in select id from public.profiles where statut = 'actif' and role = 'apprenant' and public.applies_to(m.data, data) loop
    perform public.notify_user(r.id, 'planning', 'planning', t, txt, 'planning');
  end loop;
  perform public.notify_user(m.formateur_id, 'planning', 'planning', t, txt, 'planning');
  return new;
end $$;
drop trigger if exists notify_seance on public.seances;
create trigger notify_seance after insert or update on public.seances for each row execute function public.tg_notify_seance();

-- Cours déposé : étudiants du module
create or replace function public.tg_notify_cours() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; r record;
begin
  select * into m from public.modules where id = new.module_id;
  if not found then return new; end if;
  for r in select id from public.profiles where statut = 'actif' and role = 'apprenant' and public.applies_to(m.data, data) loop
    perform public.notify_user(r.id, 'cours', new.module_id, 'Nouveau cours', coalesce(new.data->>'titre', m.data->>'nom', 'Cours'), 'cours');
  end loop;
  return new;
end $$;
drop trigger if exists notify_cours on public.cours;
create trigger notify_cours after insert on public.cours for each row execute function public.tg_notify_cours();

-- ---------- Messagerie ----------

-- Qui peut-on contacter ? (renvoie les groupes et les personnes autorisés pour la personne connectée)
create or replace function public.list_recipients() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me_role text := public.my_role(); g jsonb := '[]'::jsonb; p jsonb; f jsonb;
begin
  if me_role is null then return jsonb_build_object('groups', g, 'people', '[]'::jsonb); end if;
  if me_role = 'apprenant' then
    g := jsonb_build_array(jsonb_build_object('t','role','v','admin','label','La Direction'));
  else
    g := jsonb_build_array(
      jsonb_build_object('t','role','v','admin','label','La Direction'),
      jsonb_build_object('t','role','v','rh','label','Les ressources humaines'),
      jsonb_build_object('t','role','v','commercial','label','Le service commercial'),
      jsonb_build_object('t','role','v','formateur','label','Les enseignants'),
      jsonb_build_object('t','role','v','autre','label','L''autre personnel'),
      jsonb_build_object('t','role','v','staff','label','Tout le personnel'));
    if me_role = 'formateur' then g := g || jsonb_build_array(jsonb_build_object('t','role','v','mes_etudiants','label','Mes étudiants')); end if;
    if me_role in ('admin','rh','commercial') then g := g || jsonb_build_array(jsonb_build_object('t','role','v','apprenant','label','Tous les étudiants')); end if;
    if me_role = 'admin' then g := g || jsonb_build_array(jsonb_build_object('t','role','v','tous','label','Tout le monde')); end if;
    if me_role in ('admin','rh','commercial') then
      select coalesce(jsonb_agg(jsonb_build_object('t','groupe','v',x,'label','Étudiants : '||x)), '[]'::jsonb) into f
        from (select distinct data->>'groupe' as x from public.profiles where role = 'apprenant' and statut = 'actif' and coalesce(data->>'groupe','') <> '' order by 1) q;
      g := g || f;
    end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nom', coalesce(data->>'nom', email), 'role', role) order by coalesce(data->>'nom', email)), '[]'::jsonb) into p
    from public.profiles
   where statut = 'actif' and id <> auth.uid() and (
         (me_role = 'apprenant' and role = 'admin')
      or (me_role <> 'apprenant' and (role <> 'apprenant' or me_role in ('admin','rh','commercial'))));
  return jsonb_build_object('groups', g, 'people', p);
end $$;
grant execute on function public.list_recipients() to authenticated;

-- Envoie un message. p_to : liste de {"t":"user","id":"…"} | {"t":"role","v":"…"} | {"t":"groupe","v":"…"}
create or replace function public.send_message(p_to jsonb, p_sujet text, p_corps text, p_reply_to text default null) returns int
language plpgsql security definer set search_path = public as $$
declare me_id uuid := auth.uid(); me_role text := public.my_role(); me_nom text; spec jsonb;
        ids uuid[] := '{}'; add uuid[]; thr text; orig record; label text[] := '{}'; lab text; cnt int; rid uuid; sub text; body text;
begin
  if me_role is null then raise exception 'Non autorisé'; end if;
  sub := left(trim(coalesce(p_sujet, '')), 150); body := left(trim(coalesce(p_corps, '')), 4000);
  if body = '' then raise exception 'Message vide'; end if;
  if sub = '' then sub := '(sans objet)'; end if;
  if (select count(*) from public.inbox where user_id = me_id and kind = 'sent' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Trop de messages envoyés : réessayez plus tard';
  end if;
  select coalesce(data->>'nom', email) into me_nom from public.profiles where id = me_id;

  if p_reply_to is not null then
    -- réponse : toujours possible vers la personne qui a écrit
    select * into orig from public.inbox where id = p_reply_to and user_id = me_id and kind = 'message';
    if not found then raise exception 'Message introuvable'; end if;
    ids := array[(orig.data->>'de')::uuid]; thr := orig.data->>'thread'; label := array[orig.data->>'deNom'];
  else
    thr := gen_random_uuid()::text;
    if jsonb_typeof(p_to) <> 'array' or jsonb_array_length(p_to) = 0 or jsonb_array_length(p_to) > 20 then raise exception 'Destinataire manquant'; end if;
    for spec in select * from jsonb_array_elements(p_to) loop
      add := '{}'; lab := null;
      if spec->>'t' = 'user' then
        select array[id], coalesce(data->>'nom', email) into add, lab from public.profiles
         where id = (spec->>'id')::uuid and statut = 'actif'
           and ((me_role = 'apprenant' and role = 'admin')
             or (me_role <> 'apprenant' and (role <> 'apprenant' or me_role in ('admin','rh','commercial')
                 or (me_role = 'formateur' and exists (select 1 from public.modules m where m.formateur_id = me_id and public.applies_to(m.data, profiles.data))))));
      elsif spec->>'t' = 'role' then
        if me_role = 'apprenant' and spec->>'v' <> 'admin' then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'apprenant' and me_role not in ('admin','rh','commercial') then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'tous' and me_role <> 'admin' then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'mes_etudiants' and me_role not in ('admin','formateur') then raise exception 'Destinataire non autorisé'; end if;
        select coalesce(array_agg(id), '{}') into add from public.profiles p where statut = 'actif' and (
              (spec->>'v' = 'tous')
           or (spec->>'v' = 'staff' and role in ('admin','rh','commercial','formateur','autre'))
           or (spec->>'v' = 'mes_etudiants' and role = 'apprenant' and exists (select 1 from public.modules m where (me_role = 'admin' or m.formateur_id = me_id) and public.applies_to(m.data, p.data)))
           or (spec->>'v' in ('admin','rh','commercial','formateur','autre','apprenant') and role = spec->>'v'));
        lab := case spec->>'v' when 'admin' then 'La Direction' when 'rh' then 'Les ressources humaines' when 'commercial' then 'Le service commercial'
                 when 'formateur' then 'Les enseignants' when 'autre' then 'L''autre personnel' when 'staff' then 'Tout le personnel'
                 when 'apprenant' then 'Tous les étudiants' when 'mes_etudiants' then 'Mes étudiants' when 'tous' then 'Tout le monde' else null end;
      elsif spec->>'t' = 'groupe' then
        if me_role not in ('admin','rh','commercial') then raise exception 'Destinataire non autorisé'; end if;
        select coalesce(array_agg(id), '{}') into add from public.profiles where statut = 'actif' and role = 'apprenant' and data->>'groupe' = spec->>'v';
        lab := 'Étudiants : ' || (spec->>'v');
      end if;
      if lab is null then raise exception 'Destinataire non autorisé'; end if;
      ids := ids || add; label := label || lab;
    end loop;
  end if;

  cnt := 0;
  for rid in select distinct x from unnest(ids) x where x <> me_id loop
    insert into public.inbox(user_id, kind, ref, data) values (rid, 'message', thr,
      jsonb_build_object('thread', thr, 'sujet', sub, 'corps', body, 'de', me_id, 'deNom', me_nom, 'deRole', me_role,
                         'a', left(array_to_string(label, ', '), 200), 'lien', 'messages'));
    cnt := cnt + 1;
  end loop;
  if cnt = 0 then raise exception 'Aucun destinataire'; end if;
  insert into public.inbox(user_id, kind, ref, lu, data) values (me_id, 'sent', thr, true,
    jsonb_build_object('thread', thr, 'sujet', sub, 'corps', body, 'de', me_id, 'deNom', me_nom, 'deRole', me_role,
                       'a', left(array_to_string(label, ', '), 200), 'nb', cnt, 'lien', 'messages'));
  return cnt;
end $$;
grant execute on function public.send_message(jsonb, text, text, text) to authenticated;
