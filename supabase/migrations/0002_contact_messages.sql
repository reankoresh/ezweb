-- ============================================================================
-- ezweb — Mensajes de contacto (formulario público)
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- El formulario de contacto es público: cualquier visitante puede insertar,
-- pero nadie puede leer los mensajes (solo el equipo vía service role / dashboard).
alter table public.contact_messages enable row level security;

drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public"
  on public.contact_messages for insert
  with check (true);

-- Sin política de SELECT: ni anon ni authenticated pueden leerlos por RLS.
grant usage on schema public to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
