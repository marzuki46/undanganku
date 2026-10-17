-- Jalankan seluruh isi file ini di Supabase SQL Editor.
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text,
  storage_path text not null,
  public_url text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.invitations enable row level security;
grant usage on schema public to anon, authenticated;
grant select on public.invitations to anon;
grant select, insert, update, delete on public.invitations to authenticated;
create policy "Users can read their invitations" on public.invitations for select to authenticated using (auth.uid() = user_id);
create policy "Public can read active invitations" on public.invitations for select to anon, authenticated using (is_active = true);
create policy "Users can create their invitations" on public.invitations for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete their invitations" on public.invitations for delete to authenticated using (auth.uid() = user_id);
create policy "Users can update their invitations" on public.invitations for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public) values ('invitations', 'invitations', true) on conflict (id) do update set public = true;
create policy "Authenticated users upload to own folder" on storage.objects for insert to authenticated with check (bucket_id = 'invitations' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "Authenticated users delete own files" on storage.objects for delete to authenticated using (bucket_id = 'invitations' and owner_id = (select auth.uid()::text));
