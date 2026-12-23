-- Pedidos de acesso de quem ainda não foi liberado. Nome, e-mail e motivo vão
-- cifrados em content; email_key é um resumo com chave, só para não duplicar
-- pendente do mesmo e-mail sem guardar o e-mail em claro.
create table access_request (
  id         uuid primary key,
  email_key  text not null,
  content    bytea not null,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index access_request_one_pending on access_request (email_key) where status = 'pending';
create index access_request_pending on access_request (created_at) where status = 'pending';
