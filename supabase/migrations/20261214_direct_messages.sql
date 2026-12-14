create table if not exists public.direct_messages (
  id uuid primary key,
  sender_id uuid not null,
  recipient_id uuid not null,
  content text not null default '',
  media_id text,
  created_at timestamptz not null default now(),
  constraint direct_messages_not_self check (sender_id <> recipient_id)
);
create index if not exists direct_messages_sender_recipient_created
  on public.direct_messages (sender_id, recipient_id, created_at);
alter table public.direct_messages enable row level security;
-- Aucun accès direct anon/authenticated : seul le serveur GhostGram utilise service_role.
revoke all on table public.direct_messages from anon, authenticated;
