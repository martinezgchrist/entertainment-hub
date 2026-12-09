-- Entertainment Hub: base inicial de monetización híbrida.
-- Ejecutar en Supabase SQL Editor antes de activar campañas o mostrar anuncios.
create table if not exists public.ad_slots (
 id uuid primary key default gen_random_uuid(), slot_key text not null unique,
 label text not null, placement text not null, enabled boolean not null default false,
 provider text not null default 'manual' check(provider in ('manual','adsense','direct')),
 ad_client text, ad_slot text, notes text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.ad_events (
 id bigint generated always as identity primary key, slot_key text not null,
 event_type text not null check(event_type in ('impression','click')),
 page_path text, visitor_id text, created_at timestamptz not null default now()
);
create table if not exists public.affiliate_links (
 id uuid primary key default gen_random_uuid(), title text not null,
 category text not null default 'general', destination_url text not null,
 disclosure text not null default 'Enlace de afiliado', enabled boolean not null default false,
 clicks bigint not null default 0, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.ad_slots enable row level security;
alter table public.ad_events enable row level security;
alter table public.affiliate_links enable row level security;
drop policy if exists "Public can read enabled ad slots" on public.ad_slots;
create policy "Public can read enabled ad slots" on public.ad_slots for select to anon,authenticated using(enabled or public.current_user_is_admin());
drop policy if exists "Admins manage ad slots" on public.ad_slots;
create policy "Admins manage ad slots" on public.ad_slots for all to authenticated using(public.current_user_is_admin()) with check(public.current_user_is_admin());
drop policy if exists "Public can record ad events" on public.ad_events;
create policy "Public can record ad events" on public.ad_events for insert to anon,authenticated with check(event_type in ('impression','click') and length(slot_key) between 1 and 80 and (visitor_id is null or length(visitor_id)<=100));
drop policy if exists "Admins read ad events" on public.ad_events;
create policy "Admins read ad events" on public.ad_events for select to authenticated using(public.current_user_is_admin());
drop policy if exists "Public can read enabled affiliate links" on public.affiliate_links;
create policy "Public can read enabled affiliate links" on public.affiliate_links for select to anon,authenticated using(enabled or public.current_user_is_admin());
drop policy if exists "Admins manage affiliate links" on public.affiliate_links;
create policy "Admins manage affiliate links" on public.affiliate_links for all to authenticated using(public.current_user_is_admin()) with check(public.current_user_is_admin());
create index if not exists ad_events_created_at_idx on public.ad_events(created_at desc);
create index if not exists ad_events_slot_type_idx on public.ad_events(slot_key,event_type);
create index if not exists affiliate_links_enabled_idx on public.affiliate_links(enabled);
insert into public.ad_slots(slot_key,label,placement,notes) values
('home_top','Inicio - superior','Debajo del encabezado principal','Espacio reservado para publicidad responsive.'),
('content_inline','Contenido - integrado','Entre bloques de contenido','Evitar interrumpir la lectura.'),
('content_bottom','Contenido - inferior','Final de artículos y guías','Ubicación de baja intrusión.')
on conflict(slot_key) do nothing;
comment on table public.ad_events is 'Eventos propios; no equivalen a ingresos ni a impresiones verificadas por una red publicitaria.';
comment on table public.affiliate_links is 'Enlaces comerciales; los clics no generan comisión sin acuerdo válido.';
