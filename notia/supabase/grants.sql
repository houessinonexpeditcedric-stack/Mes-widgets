-- Droits d'accès aux tables (à exécuter une fois dans Supabase > SQL Editor).
-- La sécurité reste assurée par les règles RLS déjà en place.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
