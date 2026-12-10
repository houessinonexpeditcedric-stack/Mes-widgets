-- Assistant IA : compteur de questions par personne et par jour (limite de coût). À exécuter une fois dans Supabase (SQL Editor).
create table if not exists public.assistant_usage (
  user_id uuid not null,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.assistant_usage enable row level security;
-- Aucun accès direct pour l'application : seule la fonction Edge (clé de service) lit et écrit ce compteur.
grant select, insert, update on public.assistant_usage to service_role;
