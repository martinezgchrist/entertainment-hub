-- CMS editorial: categorias, temas, subtemas y conceptos.
create table if not exists public.editorial_content (
 id uuid primary key default gen_random_uuid(),
 content_type text not null check (content_type in ('category','topic','subtopic','concept')),
 title text not null,
 slug text,
 summary text not null default '',
 body text not null default '',
 parent_id uuid references public.editorial_content(id) on delete cascade,
 status text not null default 'draft' check (status in ('draft','review','published','archived')),
 sort_order integer not null default 0,
 metadata jsonb not null default '{}'::jsonb,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint editorial_content_parent_type_check check (
  (content_type = 'category' and parent_id is null) or
  (content_type <> 'category' and parent_id is not null)
 )
);
create index if not exists editorial_content_parent_idx on public.editorial_content(parent_id, sort_order);
create index if not exists editorial_content_status_idx on public.editorial_content(status, content_type);
alter table public.editorial_content enable row level security;
drop policy if exists "Published editorial content is public" on public.editorial_content;
create policy "Published editorial content is public" on public.editorial_content for select using (status = 'published');
drop policy if exists "Admins manage editorial content" on public.editorial_content;
create policy "Admins manage editorial content" on public.editorial_content for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Rutas de aprendizaje.
create table if not exists public.learning_paths (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 slug text,
 description text not null default '',
 category text not null check (category in ('gaming','movies','music','humor','tutorials','curiosities')),
 status text not null default 'draft' check (status in ('draft','review','published','archived')),
 objectives text[] not null default '{}',
 estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
 content_ids uuid[] not null default '{}',
 sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists learning_paths_status_idx on public.learning_paths(status, category, sort_order);
alter table public.learning_paths enable row level security;
drop policy if exists "Published learning paths are public" on public.learning_paths;
create policy "Published learning paths are public" on public.learning_paths for select using (status = 'published');
drop policy if exists "Admins manage learning paths" on public.learning_paths;
create policy "Admins manage learning paths" on public.learning_paths for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());

create or replace function public.set_editorial_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
 new.updated_at = now();
 return new;
end;
$$;
drop trigger if exists editorial_content_updated_at on public.editorial_content;
create trigger editorial_content_updated_at before update on public.editorial_content for each row execute procedure public.set_editorial_updated_at();
drop trigger if exists learning_paths_updated_at on public.learning_paths;
create trigger learning_paths_updated_at before update on public.learning_paths for each row execute procedure public.set_editorial_updated_at();
