# Spec 053 - Conflitos do PR #117 (development → main)

## Context

- Problem: o PR #117, promoção de `development` (`d5977e5`, spec 052) para
  `main` (`39c5c52`, com o PR #116 do Dependabot já mergeado), está
  `dirty`, com conflitos em `frontend/src/ui/app.css`,
  `frontend/src/ui/components/MouseFx.jsx` e `specs/README.md`.
- Affected user or operator: Caio, que precisa do PR destravado para decidir
  a promoção da correção de bugs visuais (spec 052) para produção.
- Desired outcome: PR #117 sem conflito, preservando a spec 052 aprovada e
  o `minimatch` corrigido (11.0.31) que já está na `main`.
- Why now: pedido do Caio em 2026-12-31, "resolva os conflitos", logo após
  mergear o PR #116 na `main` e abrir o PR #117.

## Requirements

- Resolver os três conflitos mantendo o lado `development`, que contém a
  camada da spec 052 em `app.css`, o gate de mídia do cursor em
  `MouseFx.jsx` e a linha da spec 052 em `specs/README.md`.
- Manter `frontend/package-lock.json` com `minimatch` 11.0.31 e
  `@isaacs/nonrecursive-glob-match` 1.1.14, como na `main` após o PR #116;
  nunca regredir para a versão vulnerável 11.0.21.
- A árvore resolvida deve ser a árvore de `development` mais o lockfile da
  `main` e estes artefatos da spec 053, sem nenhuma outra mudança.
- Publicar a resolução na branch head do PR (`development`) preservando a
  ancestralidade da `main`, para o PR deixar de estar `dirty`.
- Não mergear o PR #117, não promover para produção e não apagar branches;
  a promoção continua decisão do Caio.

## Acceptance criteria

- Dado o PR #117 `dirty`, quando a resolução for publicada, então o
  `mergeable_state` deixa de ser `dirty` e nenhum arquivo fica em conflito.
- Dada a árvore resolvida, quando comparada com `development`, então a
  única diferença de produto é `frontend/package-lock.json` com
  `minimatch` 11.0.31.
- Dada a suíte de testes do front, quando executada sobre a árvore
  resolvida, então format, lint, build e testes de UI passam, incluindo
  `bugs-visuais.spec.js` da spec 052.
- Dado o repositório público, quando o diff for conferido, então não há
  segredo, `.env`, dado pessoal nem menção a ferramenta local de segurança.

## Preserved behavior

- Correção de bugs visuais da spec 052, aprovada pelo Caio pelas capturas.
- Correção de segurança do PR #116 (`minimatch` 11.0.31) já na `main`.
- Redesign spec 048, conta lembrada spec 049, tutorial obrigatório, acesso
  aberto e separação admin/usuário comum, sem alteração.

## Out of scope

- Merge do PR #117 e promoção para produção.
- Qualquer mudança visual, de comportamento ou de dependência além da
  resolução dos conflitos e deste registro.
- Apagar branches ou alterar configurações do repositório.

## Constraints and risks

- Security and privacy: repositório público; nada de segredo ou dado pessoal
  no diff. O lockfile não pode regredir para `minimatch` vulnerável.
- Accessibility and localization: nenhuma mudança de tela; os testes de
  acessibilidade da suíte de UI continuam valendo.
- Performance and compatibility: sem impacto; `minimatch` é dependência de
  desenvolvimento transitiva do ESLint.
- Operational limits: a publicação precisa criar ancestralidade com a
  `main`; snapshot de um pai só não destrava o PR.

## Required evidence

- Tests: format:check, lint, build e suíte de UI completos na árvore
  resolvida; conferência do `minimatch` resolvido no lockfile.
- Screenshots or preview: preview do PR após a resolução; capturas novas
  dispensadas porque a árvore de produto é a já aprovada na spec 052 mais
  o lockfile da `main`.
- Validation lenses: analista de requisitos, PO, UI/UX e revisão de
  segurança local.
- Delivery evidence: head final, `mergeable_state`, checks por job e
  estado da produção, registrados em `validation.md`.

## Open decisions

- Mergear/promover o PR #117: decisão do Caio, fora desta spec.
