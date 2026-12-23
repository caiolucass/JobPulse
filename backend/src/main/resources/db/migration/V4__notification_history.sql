-- Histórico do que o servidor avisou para a conta. Título, texto e destino vão cifrados.
create table user_notification (
  id         uuid primary key,
  user_id    uuid not null references app_user (id) on delete cascade,
  content    bytea not null,
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index user_notification_user on user_notification (user_id, created_at desc);
