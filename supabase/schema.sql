-- Entertainment Hub: ejecutar una sola vez en Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('gaming','movies','music','humor','tutorials','curiosities')),
  type text not null default 'Recurso',
  description text not null default '',
  url text not null,
  tag text not null default 'Comunidad',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);

alter table public.resources enable row level security;
alter table public.favorites enable row level security;

drop policy if exists "Resources are readable by everyone" on public.resources;
create policy "Resources are readable by everyone"
  on public.resources for select using (true);

drop policy if exists "Authenticated users can add resources" on public.resources;
create policy "Authenticated users can add resources"
  on public.resources for insert to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Authors can delete their resources" on public.resources;
create policy "Authors can delete their resources"
  on public.resources for delete to authenticated
  using (auth.uid() = created_by);

drop policy if exists "Users read their own favorites" on public.favorites;
create policy "Users read their own favorites"
  on public.favorites for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users add their own favorites" on public.favorites;
create policy "Users add their own favorites"
  on public.favorites for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users remove their own favorites" on public.favorites;
create policy "Users remove their own favorites"
  on public.favorites for delete to authenticated
  using (auth.uid() = user_id);

create index if not exists resources_category_idx on public.resources(category);
create index if not exists favorites_user_idx on public.favorites(user_id);

-- Catálogo inicial. La operación es idempotente por URL.
insert into public.resources (title, category, type, description, url, tag)
values
('Steam','gaming','Plataforma','Descubre videojuegos, ofertas, reseñas y comunidades.','https://store.steampowered.com/','Gaming'),
('IGN Guides','gaming','Guías','Guías, consejos y recorridos para tus videojuegos favoritos.','https://www.ign.com/wikis','Gaming'),
('IMDb','movies','Base de datos','Explora películas, series, reparto, valoraciones y novedades.','https://www.imdb.com/','Cine'),
('Rotten Tomatoes','movies','Crítica','Consulta críticas y valoraciones de películas y series.','https://www.rottentomatoes.com/','Cine'),
('Bandcamp','music','Música','Encuentra artistas independientes y nuevos sonidos.','https://bandcamp.com/','Música'),
('NPR Music','music','Sesiones','Sesiones en vivo, entrevistas y descubrimientos musicales.','https://www.npr.org/music/','Música'),
('9GAG','humor','Comunidad','Memes, publicaciones y contenido ligero de internet.','https://9gag.com/','Humor'),
('freeCodeCamp','tutorials','Aprendizaje','Tutoriales y cursos gratuitos de programación y tecnología.','https://www.freecodecamp.org/','Aprende'),
('YouTube','tutorials','Videos','Explora tutoriales, canales y contenido audiovisual.','https://www.youtube.com/','Videos'),
('Atlas Obscura','curiosities','Exploración','Lugares, historias y curiosidades poco conocidas.','https://www.atlasobscura.com/','Curiosidades'),
('TED-Ed','curiosities','Educación','Videos animados y lecciones sobre ideas fascinantes.','https://ed.ted.com/','Ideas')
on conflict do nothing;


-- Membresías Premium (escritura exclusiva desde funciones backend con service_role).
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mp_preapproval_id text unique,
  status text not null default 'pending'
    check (status in ('pending','authorized','paused','cancelled')),
  plan_amount numeric(10,2) not null default 9.90,
  currency text not null default 'PEN' check (currency = 'PEN'),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
drop policy if exists "Users can read their own subscription" on public.subscriptions;
create policy "Users can read their own subscription"
  on public.subscriptions for select to authenticated
  using (auth.uid() = user_id);
-- No se crean políticas INSERT/UPDATE/DELETE para usuarios: solo el backend con service_role
-- puede registrar cambios confirmados por el webhook firmado de Mercado Pago.
