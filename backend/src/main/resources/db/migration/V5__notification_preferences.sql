-- Tipos de aviso e horário do resumo escolhidos pela pessoa, cifrados como o resto.
-- Sem linha, vale o padrão do código, igual ao comportamento anterior: migração só cria a tabela.
create table notification_preferences (
  user_id    uuid primary key references app_user (id) on delete cascade,
  content    bytea not null,
  updated_at timestamptz not null default now()
);
