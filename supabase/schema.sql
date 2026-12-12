create table if not exists public.conversations (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists conversations_user_updated_idx on public.conversations(user_id, updated_at desc);
alter table public.conversations enable row level security;
create policy "Users can read their conversations" on public.conversations for select using (auth.uid() = user_id);
create policy "Users can insert their conversations" on public.conversations for insert with check (auth.uid() = user_id);
create policy "Users can update their conversations" on public.conversations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their conversations" on public.conversations for delete using (auth.uid() = user_id);