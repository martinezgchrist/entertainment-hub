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


-- Perfiles y control de acceso para el panel privado de administración.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'member' check (role in ('admin','editor','member','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = public
as $ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $;
drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles" on public.profiles
  for select to authenticated using (public.current_user_is_admin());

create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end; $$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

create or replace function public.admin_set_user_role(target_user_id uuid, new_role text)
returns void language plpgsql security definer set search_path = public
as $$ begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'No autorizado';
  end if;
  if new_role not in ('admin','editor','member','suspended') then
    raise exception 'Rol no válido';
  end if;
  if target_user_id = auth.uid() and new_role <> 'admin' then
    raise exception 'No puedes quitarte tu propio rol de administrador';
  end if;
  update public.profiles set role = new_role, updated_at = now() where id = target_user_id;
  if not found then raise exception 'Usuario no encontrado'; end if;
end; $$;
grant execute on function public.admin_set_user_role(uuid,text) to authenticated;

-- Crear perfiles para cuentas que ya existían antes de instalar este módulo.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do update set email = excluded.email;

-- IMPORTANTE: después de ejecutar este script, asigna manualmente el rol admin
-- al correo propietario desde SQL Editor, sustituyendo el correo:
-- update public.profiles set role = 'admin' where email = 'TU_CORREO@DOMINIO.COM';


-- Operaciones adicionales del panel de administración.
create table if not exists public.admin_activity (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_id uuid,
  target_email text,
  details text,
  created_at timestamptz not null default now()
);
alter table public.admin_activity enable row level security;
drop policy if exists "Admins can read activity" on public.admin_activity;
create policy "Admins can read activity" on public.admin_activity
  for select to authenticated using (public.current_user_is_admin());

create or replace function public.current_user_is_suspended()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'suspended');
$$;

drop policy if exists "Authenticated users can add resources" on public.resources;
create policy "Active users can add resources"
  on public.resources for insert to authenticated
  with check (auth.uid() = created_by and not public.current_user_is_suspended());

drop policy if exists "Admins can update any resource" on public.resources;
create policy "Admins can update any resource"
  on public.resources for update to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());

drop policy if exists "Admins can delete any resource" on public.resources;
create policy "Admins can delete any resource"
  on public.resources for delete to authenticated
  using (public.current_user_is_admin());

drop policy if exists "Admins can read all subscriptions" on public.subscriptions;
create policy "Admins can read all subscriptions"
  on public.subscriptions for select to authenticated
  using (public.current_user_is_admin());

create or replace function public.log_admin_role_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.role is distinct from new.role then
    insert into public.admin_activity(actor_id, actor_email, action, target_id, target_email, details)
    values (auth.uid(), (select email from auth.users where id = auth.uid()),
      'Cambio de rol', new.id, new.email, old.role || ' → ' || new.role);
  end if;
  return new;
end;
$$;
drop trigger if exists audit_profile_role_change on public.profiles;
create trigger audit_profile_role_change after update of role on public.profiles
  for each row execute procedure public.log_admin_role_change();

create or replace function public.log_admin_resource_change()
returns trigger language plpgsql security definer set search_path = public
as $$
declare actor_email_value text;
begin
  select email into actor_email_value from auth.users where id = auth.uid();
  if tg_op = 'DELETE' then
    insert into public.admin_activity(actor_id,actor_email,action,target_id,details)
    values(auth.uid(),actor_email_value,'Recurso eliminado',old.id,old.title);
    return old;
  elsif tg_op = 'UPDATE' then
    insert into public.admin_activity(actor_id,actor_email,action,target_id,details)
    values(auth.uid(),actor_email_value,'Recurso editado',new.id,new.title);
    return new;
  end if;
  return null;
end;
$$;
drop trigger if exists audit_admin_resource_change on public.resources;
create trigger audit_admin_resource_change after update or delete on public.resources
  for each row execute procedure public.log_admin_resource_change();


-- Endurecer las restricciones para cuentas suspendidas.
DROP POLICY IF EXISTS "Users add their own favorites" ON public.favorites;
CREATE POLICY "Active users add their own favorites"
ON public.favorites FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND NOT public.current_user_is_suspended()
);

DROP POLICY IF EXISTS "Users remove their own favorites" ON public.favorites;
CREATE POLICY "Active users remove their own favorites"
ON public.favorites FOR DELETE TO authenticated
USING (
  auth.uid() = user_id
  AND NOT public.current_user_is_suspended()
);

DROP POLICY IF EXISTS "Authors can delete their resources" ON public.resources;
CREATE POLICY "Active authors can delete their resources"
ON public.resources FOR DELETE TO authenticated
USING (
  auth.uid() = created_by
  AND NOT public.current_user_is_suspended()
);


-- CMS editorial: jerarquía de contenidos y rutas de aprendizaje.
CREATE TABLE IF NOT EXISTS public.editorial_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.editorial_content(id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('category','topic','subtopic','concept')),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS editorial_content_parent_idx ON public.editorial_content(parent_id);
CREATE INDEX IF NOT EXISTS editorial_content_status_idx ON public.editorial_content(status);
ALTER TABLE public.editorial_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Published editorial content is public" ON public.editorial_content;
CREATE POLICY "Published editorial content is public"
ON public.editorial_content FOR SELECT USING (status = 'published');
DROP POLICY IF EXISTS "Editors can read all editorial content" ON public.editorial_content;
CREATE POLICY "Editors can read all editorial content"
ON public.editorial_content FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')));
DROP POLICY IF EXISTS "Editors can insert editorial content" ON public.editorial_content;
CREATE POLICY "Editors can insert editorial content"
ON public.editorial_content FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')) AND created_by=auth.uid());
DROP POLICY IF EXISTS "Editors can update editorial content" ON public.editorial_content;
CREATE POLICY "Editors can update editorial content"
ON public.editorial_content FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')));
DROP POLICY IF EXISTS "Admins can delete editorial content" ON public.editorial_content;
CREATE POLICY "Admins can delete editorial content"
ON public.editorial_content FOR DELETE TO authenticated
USING (public.current_user_is_admin());

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('gaming','movies','music','humor','tutorials','curiosities')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Published learning paths are public" ON public.learning_paths;
CREATE POLICY "Published learning paths are public"
ON public.learning_paths FOR SELECT USING (status='published');
DROP POLICY IF EXISTS "Editors can read all learning paths" ON public.learning_paths;
CREATE POLICY "Editors can read all learning paths"
ON public.learning_paths FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')));
DROP POLICY IF EXISTS "Editors can insert learning paths" ON public.learning_paths;
CREATE POLICY "Editors can insert learning paths"
ON public.learning_paths FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')) AND created_by=auth.uid());
DROP POLICY IF EXISTS "Editors can update learning paths" ON public.learning_paths;
CREATE POLICY "Editors can update learning paths"
ON public.learning_paths FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role IN ('admin','editor')));
DROP POLICY IF EXISTS "Admins can delete learning paths" ON public.learning_paths;
CREATE POLICY "Admins can delete learning paths" ON public.learning_paths
FOR DELETE TO authenticated USING (public.current_user_is_admin());


-- Seguimiento operativo del proyecto, administrado desde el panel privado.
CREATE TABLE IF NOT EXISTS public.admin_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo','in_progress','blocked','done')),
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high')),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_date date,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_tasks_status_idx ON public.admin_tasks(status);
CREATE INDEX IF NOT EXISTS admin_tasks_due_date_idx ON public.admin_tasks(due_date);
ALTER TABLE public.admin_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage project tasks" ON public.admin_tasks;
CREATE POLICY "Admins manage project tasks"
ON public.admin_tasks FOR ALL TO authenticated
USING (public.current_user_is_admin())
WITH CHECK (public.current_user_is_admin());


-- Auditoría de operaciones del módulo de seguimiento administrativo.
CREATE OR REPLACE FUNCTION public.log_admin_task_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_email_value text;
  task_id_value uuid;
  task_title_value text;
  action_value text;
BEGIN
  SELECT email INTO actor_email_value
  FROM auth.users
  WHERE id = auth.uid();

  IF TG_OP = 'DELETE' THEN
    task_id_value := OLD.id;
    task_title_value := OLD.title;
    action_value := 'Tarea eliminada';
  ELSIF TG_OP = 'INSERT' THEN
    task_id_value := NEW.id;
    task_title_value := NEW.title;
    action_value := 'Tarea creada';
  ELSE
    task_id_value := NEW.id;
    task_title_value := NEW.title;
    action_value := 'Tarea actualizada';
  END IF;

  INSERT INTO public.admin_activity
    (actor_id, actor_email, action, target_id, details)
  VALUES
    (auth.uid(), actor_email_value, action_value, task_id_value, task_title_value);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_admin_task_change ON public.admin_tasks;
CREATE TRIGGER audit_admin_task_change
AFTER INSERT OR UPDATE OR DELETE ON public.admin_tasks
FOR EACH ROW EXECUTE PROCEDURE public.log_admin_task_change();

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


-- Refuerzo idempotente del CMS (también disponible como migración independiente).
ALTER TABLE public.editorial_content
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.learning_paths
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS objectives text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS estimated_minutes integer,
  ADD COLUMN IF NOT EXISTS content_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS editorial_content_slug_unique ON public.editorial_content(slug) WHERE slug IS NOT NULL AND slug <> '';
CREATE UNIQUE INDEX IF NOT EXISTS learning_paths_slug_unique ON public.learning_paths(slug) WHERE slug IS NOT NULL AND slug <> '';

CREATE OR REPLACE FUNCTION public.validate_editorial_parent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE parent_type text;
BEGIN
  IF NEW.content_type = 'category' THEN
    IF NEW.parent_id IS NOT NULL THEN RAISE EXCEPTION 'Una categoría no puede tener elemento superior'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.parent_id IS NULL THEN RAISE EXCEPTION 'Este nivel requiere un elemento superior'; END IF;
  SELECT content_type INTO parent_type FROM public.editorial_content WHERE id = NEW.parent_id;
  IF parent_type IS NULL THEN RAISE EXCEPTION 'El elemento superior no existe'; END IF;
  IF (NEW.content_type = 'topic' AND parent_type <> 'category')
    OR (NEW.content_type = 'subtopic' AND parent_type <> 'topic')
    OR (NEW.content_type = 'concept' AND parent_type <> 'subtopic') THEN
    RAISE EXCEPTION 'La jerarquía debe ser categoría → tema → subtema → concepto';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.id = NEW.parent_id THEN RAISE EXCEPTION 'Un contenido no puede ser su propio elemento superior'; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS editorial_parent_validation ON public.editorial_content;
CREATE TRIGGER editorial_parent_validation BEFORE INSERT OR UPDATE OF content_type, parent_id ON public.editorial_content
FOR EACH ROW EXECUTE PROCEDURE public.validate_editorial_parent();

CREATE OR REPLACE FUNCTION public.audit_editorial_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor_email_value text; target_id_value uuid; target_title text; action_value text;
BEGIN
  SELECT email INTO actor_email_value FROM auth.users WHERE id = auth.uid();
  IF TG_OP = 'DELETE' THEN target_id_value := OLD.id; target_title := OLD.title; action_value := 'Contenido editorial eliminado';
  ELSIF TG_OP = 'INSERT' THEN target_id_value := NEW.id; target_title := NEW.title; action_value := 'Contenido editorial creado';
  ELSE target_id_value := NEW.id; target_title := NEW.title; action_value := 'Contenido editorial actualizado'; END IF;
  INSERT INTO public.admin_activity(actor_id,actor_email,action,target_id,details) VALUES(auth.uid(),actor_email_value,action_value,target_id_value,target_title);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS audit_editorial_content_change ON public.editorial_content;
CREATE TRIGGER audit_editorial_content_change AFTER INSERT OR UPDATE OR DELETE ON public.editorial_content
FOR EACH ROW EXECUTE PROCEDURE public.audit_editorial_change();

CREATE OR REPLACE FUNCTION public.audit_learning_path_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor_email_value text; target_id_value uuid; target_title text; action_value text;
BEGIN
  SELECT email INTO actor_email_value FROM auth.users WHERE id = auth.uid();
  IF TG_OP = 'DELETE' THEN target_id_value := OLD.id; target_title := OLD.title; action_value := 'Ruta de aprendizaje eliminada';
  ELSIF TG_OP = 'INSERT' THEN target_id_value := NEW.id; target_title := NEW.title; action_value := 'Ruta de aprendizaje creada';
  ELSE target_id_value := NEW.id; target_title := NEW.title; action_value := 'Ruta de aprendizaje actualizada'; END IF;
  INSERT INTO public.admin_activity(actor_id,actor_email,action,target_id,details) VALUES(auth.uid(),actor_email_value,action_value,target_id_value,target_title);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS audit_learning_path_change ON public.learning_paths;
CREATE TRIGGER audit_learning_path_change AFTER INSERT OR UPDATE OR DELETE ON public.learning_paths
FOR EACH ROW EXECUTE PROCEDURE public.audit_learning_path_change();

CREATE OR REPLACE FUNCTION public.set_editorial_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS editorial_content_updated_at ON public.editorial_content;
CREATE TRIGGER editorial_content_updated_at BEFORE UPDATE ON public.editorial_content FOR EACH ROW EXECUTE PROCEDURE public.set_editorial_updated_at();
DROP TRIGGER IF EXISTS learning_paths_updated_at ON public.learning_paths;
CREATE TRIGGER learning_paths_updated_at BEFORE UPDATE ON public.learning_paths FOR EACH ROW EXECUTE PROCEDURE public.set_editorial_updated_at();
