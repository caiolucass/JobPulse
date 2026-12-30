# Plano — Spec 049

## Estado atual

- Código inspecionado: `frontend/src/application/account.js` (conta
  lembrada e abertura), `store.js` (estado inicial), `ui/App.jsx`
  (telas de abertura/guia), `ui/pages/GuidePage.jsx`, locale EN e
  `frontend/tests/app.spec.js` com servidor falso.
- Correção local de 2026-12-27 (`4e0dcc4`) sobre base antiga; spec
  renumerada de 025 para 049 (025 é dedup; 048 é o redesign paralelo).
- Restrições confirmadas: branch própria a partir da `development`
  atual, sem misturar com o redesign; PR só para `development`.

## Abordagem

- Adaptar a correção via cherry-pick sobre a `development` atual,
  resolvendo conflitos preservando tutorial, acesso aberto e rótulos
  vigentes.
- Componentes afetados: só front — lembrar só o e-mail; abrir a cópia
  local somente após `/api/me` confirmar; abertura sempre em
  verificação; guia/instalar públicos também com sessão encerrada;
  título da aba; guia sem ação interna com sessão caída.
- Sem mudança de dados, schema, API ou dependência.

## Alternativas consideradas

- Abrir a cópia local e confirmar depois (estado anterior): rápido,
  mas vaza dados de sessão encerrada. Rejeitada.
- Apagar a cópia local ao cair a sessão: fecharia o vazamento, mas
  perderia mudanças pendentes. Rejeitada.
- Esperar a confirmação mantendo a cópia guardada (escolhida): custo
  é espera na abertura e offline sem dados até confirmar.

## Riscos e modos de falha

- Servidor lento: tela de verificação com texto progressivo e link
  para o guia.
- Offline: erro genérico com tentar de novo e aviso de dados
  guardados; fila pendente preservada.
- Conflito futuro com o redesign (048): arquivos tocados são de
  comportamento, não de tema; conflito, se houver, é textual.

## Migração e rollback

- Migração: conta lembrada antiga (com mais que o e-mail) continua
  lida pela dica de e-mail e é regravada mínima na confirmação.
- Rollback: reverter o PR na `development`; nenhum dado muda de forma.

## Plano de verificação

- Checks automáticos: format, lint, build e suíte de UI completa.
- Evidência visual: capturas dos estados em desktop/mobile e três
  temas, dados fictícios.
- Lentes: analista de requisitos, PO, UI/UX e pen-tester local.
- Gate de aprovação: PR para `development`; merge/promoção do dono.
