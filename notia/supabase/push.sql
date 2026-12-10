-- Notifications « push » sur les téléphones et ordinateurs (même site fermé).
-- À exécuter une fois dans Supabase > SQL Editor, APRÈS notifications.sql.
-- Voir INSTALLATION.md (partie « Notifications push ») pour la fonction d'envoi et les secrets.

create extension if not exists pg_net with schema extensions;

-- Un abonnement = un appareil (navigateur) d'une personne
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null,
  p256dh text not null,
  auth text not null,
  ua text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);
alter table public.push_subs enable row level security;
grant select, delete on public.push_subs to authenticated;
drop policy if exists push_subs_select on public.push_subs;
create policy push_subs_select on public.push_subs for select to authenticated using (user_id = auth.uid());
drop policy if exists push_subs_delete on public.push_subs;
create policy push_subs_delete on public.push_subs for delete to authenticated using (user_id = auth.uid());
-- La fonction d'envoi (rôle service_role) lit les abonnements et retire ceux qui ont expiré
grant usage on schema public to service_role;
grant select, delete on public.push_subs to service_role;
-- Pas d'insertion directe : tout passe par push_register (un appareil ne peut appartenir qu'à une personne à la fois)

-- Adresse de la fonction d'envoi et secret partagé : jamais lisibles depuis l'application
create table if not exists public.push_config (url text not null, secret text not null);
alter table public.push_config enable row level security;
revoke all on public.push_config from public, anon, authenticated;

create or replace function public.push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is null then raise exception 'Non autorisé'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or coalesce(p_p256dh,'') = '' or coalesce(p_auth,'') = '' then
    raise exception 'Abonnement invalide';
  end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth, ua)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(coalesce(p_ua,''), 200))
  on conflict (endpoint) do update set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua;
  -- au plus 10 appareils par personne : les plus anciens sont retirés
  delete from public.push_subs where user_id = auth.uid() and endpoint not in (
    select endpoint from public.push_subs where user_id = auth.uid() order by created_at desc limit 10);
end $$;
grant execute on function public.push_register(text, text, text, text) to authenticated;

create or replace function public.push_unregister(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() $$;
grant execute on function public.push_unregister(text) to authenticated;

-- À chaque nouvelle notification non lue (ou regroupement), prévenir la fonction d'envoi.
-- Une panne de la fonction ou de pg_net ne doit jamais empêcher la création de la notification.
create or replace function public.tg_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if new.kind = 'sent' or new.lu then return new; end if;
  if tg_op = 'UPDATE' and new.n <= old.n then return new; end if;
  if not exists (select 1 from public.push_subs where user_id = new.user_id) then return new; end if;
  select * into c from public.push_config limit 1;
  if not found then return new; end if;
  begin
    perform net.http_post(url := c.url, body := jsonb_build_object('record', to_jsonb(new)),
                          headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret));
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists inbox_push on public.inbox;
create trigger inbox_push after insert or update on public.inbox for each row execute function public.tg_push();
