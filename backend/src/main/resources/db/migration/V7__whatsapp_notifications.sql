-- Avisos pelo WhatsApp, só com permissão explícita da pessoa e número confirmado.
-- O número vai cifrado; o hash com chave serve para achar a conta quando a pessoa
-- responde PARAR no próprio WhatsApp, sem guardar o número legível.
create table whatsapp_subscription (
  user_id         uuid primary key references app_user (id) on delete cascade,
  phone           bytea not null,
  phone_hash      text not null,
  status          text not null check (status in ('pending', 'active', 'revoked')),
  consent_at      timestamptz not null,
  consent_version text not null,
  verified_at     timestamptz,
  code_hash       text,
  code_expires_at timestamptz,
  code_attempts   int not null default 0,
  last_sent_at    timestamptz,
  updated_at      timestamptz not null default now()
);
create index whatsapp_subscription_phone on whatsapp_subscription (phone_hash);
create index whatsapp_subscription_active on whatsapp_subscription (status) where status = 'active';

-- Quem respondeu PARAR: supressão por tempo, para nenhuma conta voltar a mandar código.
create table whatsapp_opt_out (
  phone_hash   text primary key,
  opted_out_at timestamptz not null default now()
);
-- Teto de códigos por número de destino, somando todas as contas (anti-spam/custo).
create table whatsapp_verification (
  phone_hash text not null,
  sent_at    timestamptz not null default now()
);
create index whatsapp_verification_phone on whatsapp_verification (phone_hash, sent_at desc);
