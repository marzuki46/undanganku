-- Jalankan di Supabase SQL Editor (untuk database yang sudah ada).
-- Menambahkan kemampuan memperbarui undangan (fitur "Timpa").

grant update on public.invitations to authenticated;

drop policy if exists "Users can update their invitations" on public.invitations;
create policy "Users can update their invitations" on public.invitations
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
