-- ============================================================================
-- ezweb — Esquema inicial de Supabase (roles + publicaciones + RLS)
-- Aplicar con: supabase db push  (o pegando este archivo en el SQL Editor)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tabla de perfiles (1:1 con auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tabla de publicaciones de redes sociales
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  channels text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'published', 'failed')),
  scheduled_for timestamptz,
  meta_post_id text,
  whatsapp_message_id text,
  calendar_event_id text,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_scheduled_for_idx on public.posts (scheduled_for);
create index if not exists posts_created_by_idx on public.posts (created_by);

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Crear perfil automáticamente al registrarse (rol por defecto: editor)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    'editor'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Funciones auxiliares de autorización (usadas por las políticas RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_team_member()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.posts enable row level security;

-- Perfiles: cada usuario lee su perfil; solo admin lee/edita el resto.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

drop policy if exists "profiles_admin_select_all" on public.profiles;
create policy "profiles_admin_select_all"
  on public.profiles for select
  using (public.is_admin());

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Publicaciones: el equipo (editor/admin) puede leer, crear, editar y borrar.
drop policy if exists "posts_select_team" on public.posts;
create policy "posts_select_team"
  on public.posts for select
  using (public.is_team_member());

drop policy if exists "posts_insert_team" on public.posts;
create policy "posts_insert_team"
  on public.posts for insert
  with check (public.is_team_member() and created_by = auth.uid());

drop policy if exists "posts_update_team" on public.posts;
create policy "posts_update_team"
  on public.posts for update
  using (public.is_team_member());

drop policy if exists "posts_delete_team" on public.posts;
create policy "posts_delete_team"
  on public.posts for delete
  using (public.is_team_member());

-- ---------------------------------------------------------------------------
-- Grants (roles anon/authenticated no acceden a datos fuera de su alcance)
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.posts to authenticated;
