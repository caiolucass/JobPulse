-- E-mails liberados pelo dono dentro do app. A lista da configuração continua
-- valendo como reserva, para o dono nunca ficar trancado fora.
create table allowed_email (
  email      text primary key check (email = lower(email)),
  added_by   text not null,
  created_at timestamptz not null default now()
);
