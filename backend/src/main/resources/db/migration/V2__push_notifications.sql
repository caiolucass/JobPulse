-- Um navegador ou celular que aceita notificações. O id é o hash do endereço; o endereço e as chaves vão cifrados.
create table push_subscription (
  id           text primary key,
  user_id      uuid not null references app_user (id) on delete cascade,
  content      bytea not null,
  created_at   timestamptz not null default now(),
  -- Até quando os avisos já foram enviados para os aparelhos da conta.
  last_sent_at timestamptz
);
create index push_subscription_user on push_subscription (user_id, created_at desc);

-- Chaves que o próprio servidor cria e guarda cifradas.
create table server_key (
  name    text primary key,
  content bytea not null
);
