# Plan - Spec 052

## Current state

- Relevant code, data, tests and deployment path inspected: development 9b30088, main/produção 1697a3f conferidos no GitHub em 2026-12-31; AlertsPage, Toast, MouseFx, NotificationsPanel, App e camadas finais de app.css.
- Constraints confirmed: entrega local para aprovação, sem push/PR/merge/promoção.

## Approach

- Chosen approach: corrigir na camada final da spec 048 e nos componentes quando a causa for estrutural, sem reescrever camadas históricas.
- Affected components: frontend/src/ui/app.css, AlertsPage/Toast/MouseFx/NotificationsPanel se necessário, testes UI.
- Data or interface changes: nenhuma de dados; só apresentação e posicionamento.
- Dependencies and permissions: nenhuma nova.

## Alternatives considered

- Remendo por recorte: rápido, mas não corrige equivalentes; rejeitado.
- Reescrever app.css: risco alto e fora do escopo; rejeitado.

## Risks and failure modes

- Risk, impact and mitigation: cascata histórica voltar a vencer; testes geométricos e capturas nos três temas.
- Risk, impact and mitigation: toast esconder ação; posicionamento e empilhamento testados geometricamente.

## Migration and rollback

- Migration path: nenhuma.
- Rollback path: descartar a branch local; produção não muda nesta passada.

## Verification plan

- Automated checks: testes novos, format:check, lint, build, suíte UI completa.
- Manual or visual evidence: capturas de página inteira desktop/mobile nos três temas, conferidas uma a uma.
- Validation lenses: analista, PO, UI/UX e revisão de segurança local.
- Approval gate: Caio aprova pelas capturas antes de qualquer publicação.
