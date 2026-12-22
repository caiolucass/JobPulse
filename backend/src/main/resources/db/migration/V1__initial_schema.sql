create table app_user (
  id                   uuid primary key default gen_random_uuid(),
  email                text not null unique check (email = lower(email)),
  name                 text not null default '',
  created_at           timestamptz not null default now(),
  -- Sessões abertas antes disto não valem mais.
  sessions_valid_since timestamptz not null default 'epoch',
  digest_active        boolean not null default false,
  -- Até quando os avisos já foram enviados por e-mail.
  digest_sent_at       timestamptz,
  -- Vai no link "parar de receber": não dá acesso a mais nada.
  unsubscribe_token    uuid not null default gen_random_uuid() unique
);

create table sign_in (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references app_user (id) on delete cascade,
  at       timestamptz not null default now(),
  provider text not null,
  device   text not null
);
create index sign_in_user on sign_in (user_id, id desc);

-- O app funciona sem internet e sincroniza itens inteiros, por isso jsonb e não uma tabela por tipo.
-- Perfil, currículos e candidaturas são gravados cifrados: {"c": "..."}.
create table document (
  user_id    uuid not null references app_user (id) on delete cascade,
  path       text collate "C" not null check (path ~ '^(config/perfil|(vagas|curriculos|candidaturas|avisos)/[a-z0-9-]{1,120})$'),
  content    jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);
