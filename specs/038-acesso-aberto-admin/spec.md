# 038 — Acesso aberto, dono como único administrador

Substitui a parte de lista de acesso das specs 004, 010-pedir-acesso,
022 e 030. A visão admin/usuário comum da 022 continua; o que muda é
quem entra: **qualquer pessoa** com e-mail confirmado.

## Regras

1. **Entrada aberta.** Google, GitHub (e LinkedIn, se configurado) com
   e-mail confirmado pelo provedor, e conta pessoal (e-mail + senha)
   depois de confirmar o código enviado ao e-mail, entram direto.
   Nenhuma lista, aprovação ou pedido no caminho. Conta nova nasce no
   primeiro login confirmado.
2. **Um administrador.** Só o dono é ADM: `ADMIN_EMAIL` quando definido;
   sem ele, o **primeiro** e-mail de `ALLOWED_EMAILS` (compatibilidade
   com a instalação atual, sem trocar variável em produção). Os demais
   e-mails de `ALLOWED_EMAILS` não têm efeito nenhum. Sem nenhum dos
   dois, ninguém é ADM — e todo mundo continua entrando como usuário
   comum.
3. **Usuário comum** não vê a seção Administração em Ajustes, não vê
   lista de usuários/e-mails (ela deixa de existir) e vê só os próprios
   dados. O servidor continua conferindo papel onde houver função de
   ADM; hoje a seção é só informativa e nenhum endpoint expõe usuários.
4. **Saem:** pedidos de acesso (formulário, endpoints, serviço, tabela,
   avisos), painel de e-mails liberados, endpoints
   `/api/access-requests`, `/api/account/access-requests`,
   `/api/account/allowed-emails`, códigos `not_allowed` /
   `#login-not-allowed` e toda copy de "só liberados".
5. **Segurança mantida:** e-mail confirmado continua obrigatório
   (Google OIDC `email_verified`, GitHub primário verificado de
   `/user/emails`, código de 6 dígitos na conta pessoal com as proteções
   anti-pré-hijacking atuais); erros genéricos sem detalhe interno nem
   enumeração; rate limit das rotas abertas e do login pessoal; sessão
   com validade máxima de 30 dias e "sair de todos os aparelhos";
   isolamento por conta em toda consulta.
6. **Migração:** `V9` apaga `allowed_email` e `access_request`
   (dado pessoal sem uso: e-mails e pedidos). Contas, credenciais
   pessoais e sessões existentes não são tocadas — quem já entrava
   continua entrando, agora sem depender de lista. Rollback do código
   antigo exige recriar as duas tabelas vazias (V3/V6) antes de subir a
   versão anterior; por isso, backup do banco antes do deploy.

## Aceitação

- E-mail nunca visto entra com Google/GitHub e com conta pessoal
  confirmada, como `role=user`, `owner=false`.
- O dono entra como `role=admin`, `owner=true`, com `ADMIN_EMAIL` ou
  só com o primeiro `ALLOWED_EMAILS`; o segundo e-mail da lista antiga
  é usuário comum.
- E-mail não confirmado continua recusado (`email-not-verified`), e
  senha/código errados continuam com erro genérico.
- Endpoints removidos respondem 401/404 genérico, nunca lista.
- Ajustes: ADM vê Administração (informativa, sem lista); usuário
  comum não vê Administração nem qualquer lista de usuários.
- Login não mostra pedido de acesso nem texto de liberação.
