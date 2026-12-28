-- Les avis sont publiés directement (Gaëlle peut les masquer ou supprimer)
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert to authenticated with check (user_id = auth.uid());
