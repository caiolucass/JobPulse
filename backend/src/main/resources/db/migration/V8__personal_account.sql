-- Conta pessoal (e-mail + senha). A senha só existe como hash BCrypt.
-- Confirmar o e-mail por código é obrigatório antes de entrar: sem isso,
-- qualquer pessoa cadastraria o e-mail liberado de outra.
create table personal_credential (
  email         text primary key check (email = lower(email)),
  name          text not null default '',
  password_hash text not null,
  verified_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Código de confirmação/recuperação: só o hash, validade curta, tentativas contadas.
create table auth_code (
  email      text not null check (email = lower(email)),
  purpose    text not null check (purpose in ('register', 'reset')),
  code_hash  text not null,
  expires_at timestamptz not null,
  attempts   int not null default 0,
  -- Cadastro: nome/senha só valem depois que o código confirma o e-mail.
  -- Trocar o cadastro invalida o código anterior junto.
  pending_name text,
  pending_password_hash text,
  created_at timestamptz not null default now(),
  primary key (email, purpose)
);
