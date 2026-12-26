-- Contrôle des signatures de présence : code qui change toutes les 30 secondes (chiffres + QR code),
-- localisation du téléphone et liste « à vérifier » pour l'enseignant.
-- À exécuter UNE FOIS dans Supabase > SQL Editor (après presence.sql, presence-signature.sql et presence-retard.sql). Sans danger si relancé.
--  1) L'enseignant (ou la Direction) affiche un code à 4 chiffres, qui change toutes les 30 secondes (et son QR code).
--     L'étudiant doit le saisir (ou scanner le QR code) pour signer : il faut donc voir l'écran de la classe.
--     Seul le code affiché est accepté (un code périmé est refusé) ; une fois le code validé, l'étudiant a 3 minutes pour dessiner sa signature.
--  2) Au moment de signer, la position du téléphone est comparée à celle de l'école (Paramètres > « Position de l'école »).
--     Un téléphone éloigné, ou sans position, n'est pas refusé : la signature est marquée « à vérifier ».
--  3) Un même téléphone qui signe pour deux étudiants est repéré. L'enseignant confirme ou retire les signatures douteuses.

create table if not exists public.appel_secrets (
  appel_id text primary key references public.appels(id) on delete cascade,
  secret text not null
);
alter table public.appel_secrets enable row level security;
revoke all on public.appel_secrets from anon, authenticated;       -- invisible pour l'application : seules les fonctions ci-dessous y accèdent
grant select, insert, update, delete on public.appel_secrets to service_role;

alter table public.emargements add column if not exists ctl text;      -- na | ok | loin | sans_position
alter table public.emargements add column if not exists dist int;      -- distance à l'école (mètres)
alter table public.emargements add column if not exists dev text;      -- identifiant aléatoire du téléphone
alter table public.emargements add column if not exists verif text;    -- confirme (validé par l'enseignant)

create or replace function public.presence_code(p_secret text, p_slot bigint) returns text
language sql immutable as $$
  select lpad((('x' || substr(md5(p_secret || ':' || p_slot::text), 1, 7))::bit(28)::int % 10000)::text, 4, '0')
$$;

-- L'enseignant ou la Direction lit le code du moment (à rafraîchir toutes les 30 secondes)
create or replace function public.get_presence_code(p_appel text) returns json
language plpgsql security definer set search_path = public as $$
declare a record; sec text; ep numeric := extract(epoch from now());
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if not (public.my_role() = 'admin' or public.teaches(a.module_id)) then raise exception 'Action non autorisée'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  select secret into sec from public.appel_secrets where appel_id = p_appel;
  if sec is null then
    sec := md5(random()::text || clock_timestamp()::text || p_appel);
    insert into public.appel_secrets(appel_id, secret) values (p_appel, sec)
      on conflict (appel_id) do update set secret = excluded.secret;
  end if;
  return json_build_object('code', public.presence_code(sec, floor(ep / 30)::bigint), 'secs', 30 - (ep::bigint % 30));
end $$;

drop function if exists public.sign_presence(text, text);
drop function if exists public.sign_presence(text, text, text, double precision, double precision, double precision, text);

-- L'étudiant saisit (ou scanne) le code : seul le code AFFICHÉ est accepté (3 secondes de marge pour la connexion).
-- Le serveur lui remet un laissez-passer valable 3 minutes : le temps de dessiner sa signature, sans que l'ancien code serve de nouveau.
create or replace function public.check_presence_code(p_appel text, p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare a record; sec text; ep numeric := extract(epoch from now()); slot bigint := floor(extract(epoch from now()) / 30)::bigint; ex bigint := extract(epoch from now())::bigint + 180;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  if public.my_role() is distinct from 'apprenant' then raise exception 'Action non autorisée'; end if;
  if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  select secret into sec from public.appel_secrets where appel_id = p_appel;
  if sec is null or p_code is null or p_code !~ '^[0-9]{4}$'
     or not (p_code = public.presence_code(sec, slot) or ((ep::bigint % 30) < 3 and p_code = public.presence_code(sec, slot - 1))) then
    raise exception 'Code incorrect ou expiré : regardez le code affiché par l''enseignant';
  end if;
  return ex::text || '.' || md5(sec || ':' || auth.uid()::text || ':' || ex::text || ':' || p_appel);
end $$;

create or replace function public.sign_presence(p_appel text, p_sig text default null, p_ticket text default null,
  p_lat double precision default null, p_lng double precision default null, p_acc double precision default null, p_dev text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a record; me_role text := public.my_role(); nm text; s text := null; late int := 0; mins int;
        sec text; tex text;
        lat0 double precision; lng0 double precision; ray double precision := 300; d int := null; c text := 'na'; dv text := null;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  if me_role = 'apprenant' then
    if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
    -- 1) laissez-passer obtenu en saisissant le bon code (valable 3 minutes)
    select secret into sec from public.appel_secrets where appel_id = p_appel;
    tex := split_part(coalesce(p_ticket, ''), '.', 1);
    if sec is null or tex !~ '^[0-9]{1,12}$' or tex::bigint < extract(epoch from now())::bigint
       or split_part(p_ticket, '.', 2) <> md5(sec || ':' || auth.uid()::text || ':' || tex || ':' || p_appel) then
      raise exception 'Code incorrect ou expiré : regardez le code affiché par l''enseignant';
    end if;
    -- 2) position du téléphone
    begin
      select nullif(data->>'geo_lat', '')::double precision, nullif(data->>'geo_lng', '')::double precision, coalesce(nullif(data->>'geo_rayon', '')::double precision, 300)
        into lat0, lng0, ray from public.settings where key = 'main';
    exception when others then lat0 := null; end;
    if lat0 is not null and lng0 is not null then
      if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then c := 'sans_position';
      else
        d := round(6371000 * 2 * asin(sqrt(sin(radians(p_lat - lat0) / 2) ^ 2 + cos(radians(lat0)) * cos(radians(p_lat)) * sin(radians(p_lng - lng0) / 2) ^ 2)))::int;
        c := case when d <= ray + least(greatest(coalesce(p_acc, 0), 0), 150) then 'ok' else 'loin' end;
      end if;
    end if;
    if p_dev ~ '^[A-Za-z0-9_-]{8,64}$' then dv := p_dev; end if;
    begin
      mins := floor(extract(epoch from ((now() at time zone 'Europe/Paris') - ((a.date || ' ' || coalesce(a.debut, '00:00'))::timestamp))) / 60)::int;
      if mins > 15 then late := mins; end if;
    exception when others then late := 0; end;
  elsif me_role = 'formateur' then
    if not public.teaches(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  else raise exception 'Action non autorisée'; end if;
  if p_sig is not null and p_sig like 'data:image/png;base64,%' and length(p_sig) <= 120000 then s := p_sig; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.emargements(appel_id, user_id, role, nom, sig, retard, ctl, dist, dev)
  values (p_appel, auth.uid(), me_role, nm, s, late, c, d, dv) on conflict do nothing;
end $$;

-- L'enseignant du module ou la Direction confirme (p_ok = true) ou retire (p_ok = false) la signature d'un étudiant
create or replace function public.review_presence(p_appel text, p_user uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if not (public.my_role() = 'admin' or public.teaches(a.module_id)) then raise exception 'Action non autorisée'; end if;
  if p_ok then
    update public.emargements set verif = 'confirme' where appel_id = p_appel and user_id = p_user and role = 'apprenant';
  else
    delete from public.emargements where appel_id = p_appel and user_id = p_user and role = 'apprenant';
  end if;
end $$;

revoke all on function public.presence_code(text, bigint), public.get_presence_code(text), public.check_presence_code(text, text),
  public.sign_presence(text, text, text, double precision, double precision, double precision, text),
  public.review_presence(text, uuid, boolean) from public, anon;
grant execute on function public.get_presence_code(text), public.check_presence_code(text, text),
  public.sign_presence(text, text, text, double precision, double precision, double precision, text),
  public.review_presence(text, uuid, boolean) to authenticated;
