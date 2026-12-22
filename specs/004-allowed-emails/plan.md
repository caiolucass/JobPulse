# Plano
- Migração V3: tabela `allowed_email` (e-mail normalizado, quem incluiu, quando).
- Domínio: `AllowedEmail` + `AllowedEmailRepository`; `AccessPolicy` passa a aceitar bootstrap ou banco e sabe quem é o dono (primeiro do bootstrap).
- Aplicação: `AccessService` com as regras (só dono, validação, duplicado, protegido).
- Web: `GET/POST/DELETE /api/account/allowed-emails`, sempre com `@CurrentUser`; `/api/me` informa `owner` para a tela decidir se mostra o painel.
- Front: painel "Acesso" em Ajustes, visível só para o dono; ações em `application/account.js`; textos de erro em `errors.js`.
- Testes: integração no back (dono inclui, convidado entra, comum é recusado, remoção encerra sessão) e tela no front com servidor falso.
