create table usuario (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique check (email = lower(email)),
  nome        text not null default '',
  criado      timestamptz not null default now(),
  -- Até quando os avisos já foram enviados por e-mail.
  email_ate   timestamptz,
  -- Cópia do que está no perfil, que é cifrado.
  quer_email  boolean not null default false,
  -- Sessões abertas antes disto não valem mais.
  sessoes_desde timestamptz not null default now(),
  -- Vai no link "parar de receber": não dá acesso a mais nada.
  descadastro uuid not null default gen_random_uuid() unique
);

create table acesso (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null references usuario (id) on delete cascade,
  quando     timestamptz not null default now(),
  provedor   text not null,
  aparelho   text not null
);
create index acesso_usuario on acesso (usuario_id, id desc);

-- Perfil, currículos e candidaturas são gravados cifrados: {"c": "..."}.
-- O app funciona sem internet e sincroniza documentos inteiros, por isso jsonb e não uma tabela por tipo.
create table documento (
  usuario_id uuid not null references usuario (id) on delete cascade,
  caminho    text collate "C" not null check (caminho ~ '^(config/perfil|(vagas|curriculos|candidaturas|avisos)/[a-z0-9-]{1,120})$'),
  dados      jsonb not null check (jsonb_typeof(dados) = 'object'),
  atualizado timestamptz not null default now(),
  primary key (usuario_id, caminho)
);
