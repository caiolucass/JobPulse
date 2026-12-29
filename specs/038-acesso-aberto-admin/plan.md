# 038 — Plano

- **Back:** `AccessPolicy` vira `AdminPolicy` (normalizar e-mail, papel
  do dono, validade de sessão — sem `allows`). `AccountService.signIn`
  cria/acha a conta para qualquer e-mail confirmado e devolve `User`.
  Serviços OAuth renomeados para `Verified*` (só conferem e-mail
  confirmado). Apagar `AccessService`, `AccessRequestService`, domínio
  e JDBC de `AllowedEmail`/`AccessRequest`, controladores, seeder da
  reserva e a rota aberta `/api/access-requests` (SecurityConfig +
  RequestGuardFilter). Resumo diário deixa de filtrar por lista.
  `IdentityProperties` ganha `adminEmail`; `allowedEmails` fica como
  legado só para achar o dono. Migração `V9` apaga as tabelas mortas.
- **Front:** apagar formulário de pedido (LoginPage), painel de lista
  (`AccessPanel` vira `AdminPanel` informativo, só ADM), ações/estado
  de lista e pedidos (`account.js`, `store.js`), códigos de erro e
  aviso `not-allowed`, copy do guia/login/ajustes e traduções EN
  correspondentes. Papel continua vindo do servidor (`/api/me`).
- **Docs/config:** README, SECURITY, `.env.example`,
  `deploy/.env.example`, CI (`ADMIN_EMAIL`), specs/README (038 entra;
  004/010-pedir-acesso marcadas substituídas também por ela).
- **Testes:** `AdminPolicyTest` novo; conta pessoal de e-mail qualquer
  entra; integração: estranho entra como usuário, dono é ADM, segundo
  da lista antiga é comum, endpoints removidos não expõem nada;
  front: login sem pedido, Ajustes ADM x comum. Apagar testes dos
  serviços removidos.
- **Validação:** lint/build/testes de UI, `mvn test` do que der sem
  banco, agentes locais (analista/PO/UI-UX/revisão de segurança, fora do git) e
  capturas login + Ajustes ADM/comum. Sem PR nesta passada.
