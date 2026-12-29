# 038 — Validação

- Back: `AdminPolicyTest` novo (ADMIN_EMAIL, fallback legado, sem dono,
  sessão sem lista); conta pessoal de e-mail novo entra
  (`PersonalAccountServiceTest`); integração reescrita (estranho entra como
  usuário, dono ADM, 2º da lista comum, endpoints removidos 401/404 sem
  e-mails, tabelas apagadas, rate limit de rota aberta). Maven local não
  baixou dependências (proxy/SSL do ambiente): rodar no CI.
- Front: login sem pedido/liberação, Ajustes ADM x comum, EN aberto
  (app/agentes/fluxos/entrada). Capturas em
  `~/workspace/jobpulse-acesso-aberto-capturas/depois/` (login, ajustes
  admin/comum).
- Agentes locais (analista/PO/UI-UX/revisão de segurança, fora do git): sem lista de
  usuários exposta, erros genéricos, PII morta apagada na V9.
