# Tasks — Spec 051

## Specify

- [x] Confirmar problema, hipótese, requisitos, critérios,
  exclusões e evidência (spec.md).

## Plan

- [x] Inspecionar teste, `MenuOverlay`, `EntryLayout`,
  `Navigation`, `App` e config do Playwright; registrar abordagem,
  alternativas, riscos e rollback (plan.md).

## Build

- [x] Reproduzir a instabilidade com repetições controladas e
  registrar contagem/erro.
- [x] Provar a causa raiz com evidência observável (clique durante
  a verificação de sessão desmonta o overlay ao confirmar).
- [x] Aplicar a sincronização por estado observável nos testes
  logados que clicam em "Abrir menu" sem esperar a tela principal.
- [x] Atualizar artefatos se a causa ou o escopo mudarem.

## Verify

- [x] Repetições do teste alvo depois da correção.
- [x] `format:check`, `lint`, `build`, arquivo completo e suíte UI.
- [x] Quatro lentes aplicadas, achados do escopo corrigidos.
- [x] Diff conferido: só teste/docs, ou mudança de produto
  descrita e capturada.

## Deploy

- [x] Publicar na `development` via snapshot, conferindo head
  remoto antes e árvore depois.
- [x] Acompanhar checks do PR #114 até concluírem e registrar por
  nome/conclusão em validation.md.
- [x] Registrar estado final: PR #114, preview, produção
  inalterada e decisão restante do Caio.
