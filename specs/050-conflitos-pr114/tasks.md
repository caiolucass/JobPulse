# Tasks — Spec 050

## Specify

- [x] Confirmar pedido, escopo, exclusões e evidência exigida.
- [x] Ler skills, conectores, `AGENTS.md` e specs 047/048/049.

## Plan

- [x] Conferir heads remotos de `development` e `main` e checks
      finais do PR #113.
- [x] Reproduzir o conflito em clone limpo e listar os arquivos.
- [x] Registrar abordagem, alternativas, riscos e rollback.

## Build

- [x] Resolver `frontend/src/ui/app.css` mantendo a camada 048
      sobre o bloco 047 idêntico nos dois lados.
- [x] Resolver `frontend/tests/dark-bugs.spec.js` mantendo as cores
      esperadas da paleta 048.
- [x] Conferir árvore resolvida idêntica à `development` no
      produto.

## Verify

- [x] Rodar format:check, lint, build e suíte de UI.
- [x] Validar nas quatro lentes e aplicar achados no escopo.
- [x] Registrar evidência, limitações e estado exato em
      `validation.md`.

## Deploy

- [x] Publicar a resolução na `development` por rota que preserve
      os dois pais do merge commit (editor de conflitos do GitHub,
      `81fe2bd`).
- [x] Publicar esta spec 050 (só documentação) na `development`.
- [x] Reler PR #114: mergeable_state, checks e preview.
- [x] Confirmar `main`/PRD inalterada e registrar o que falta para
      o Caio mergear.
