-- Spec 038: entrada aberta, sem lista de e-mails liberados nem pedidos de acesso.
-- As tabelas guardam dado pessoal (e-mails e pedidos cifrados) sem uso: apaga.
-- Contas, credenciais pessoais e sessões não são tocadas. Rollback para a versão
-- anterior exige recriar as tabelas vazias (V3/V6) antes de subir o código antigo.
drop table if exists access_request;
drop table if exists allowed_email;
