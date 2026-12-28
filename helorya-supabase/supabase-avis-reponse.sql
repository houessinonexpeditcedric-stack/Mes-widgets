-- Réponse de Gaëlle aux avis clients (à lancer une fois)
alter table public.reviews add column if not exists reply text;
