# Plan - Spec 053

## Current state

- PR #117: head `development` em `d5977e5` (spec 052, PR #115 mergeado),
  base `main` em `39c5c52` (PR #116 do Dependabot mergeado pelo Caio em
  2026-12-31), `mergeable_state: dirty`.
- Base comum dos dois lados: `9774e4f` (spec 047). As specs 048–051
  entraram na `main` via squash do PR #114 e na `development` pelos
  commits originais, então o merge enxerga os dois lados alterando os
  mesmos arquivos desde a base comum.
- Conflitos reproduzidos localmente em clone limpo, só três arquivos:
  `frontend/src/ui/app.css` (conteúdo), `frontend/src/ui/components/MouseFx.jsx`
  (add/add) e `specs/README.md` (conteúdo). Em todos, o lado `development`
  é o correto: contém a spec 052; o lado `main` é a árvore anterior à 052.
- `frontend/package-lock.json` auto-mergeou para o lado da `main`:
  `minimatch` 11.0.31 e `@isaacs/nonrecursive-glob-match` 1.1.14. A
  `development` ainda tinha 11.0.21/1.1.9, porque a correção do PR #116
  entrou direto na `main`.
- Diferença de árvore `main` → `development`: só a spec 052 (8 arquivos)
  e o lockfile antigo. Nenhum conflito semântico de produto.

## Approach

- Resolver os três conflitos mantendo integralmente o lado `development`
  (`--ours` no merge de `main` dentro de `development`).
- Manter o lockfile auto-mergeado da `main`, conferindo `minimatch`
  11.0.31 no resultado.
- Árvore final esperada: `development` + lockfile da `main` + artefatos
  desta spec 053 e a linha dela em `specs/README.md`.
- Publicar com ancestralidade: merge commit com os dois pais na branch
  `development`, pelo editor de conflitos do GitHub ou caminho legítimo
  equivalente, como na spec 050. Snapshot de um pai só não destrava.
- Acompanhar os checks do novo head até concluírem; corrigir falha causada
  pela resolução dentro do escopo. Não mergear o PR.

## Alternatives considered

- Manter o lado `main` nos conflitos: descartado, apagaria a spec 052
  aprovada (camada de CSS, gate do cursor e linha no índice de specs).
- Rebase da `development` sobre a `main`: descartado, reescreveria o
  histórico da branch compartilhada e do PR aberto.
- Snapshot de arquivos resolvidos sem merge commit: descartado, não cria
  ancestralidade e o PR continuaria `dirty`, como visto na spec 050.

## Risks and failure modes

- Regredir o lockfile para `minimatch` 11.0.21 ao resolver: mitigado
  conferindo a versão no lockfile resolvido e no diff final.
- Perder parte da spec 052 num conflito: mitigado comparando a árvore
  resolvida com `development` arquivo a arquivo.
- Publicação sem ancestralidade não destravar: mitigado usando o editor
  de conflitos do GitHub, que cria o merge commit com dois pais.
- Checks cancelados ou instáveis no novo head: distinguir cancelamento e
  instabilidade de falha de código antes de alarmar, como na spec 051.

## Migration and rollback

- Migration path: nenhuma migração de dados; só resolução de merge e
  registro SDD.
- Rollback path: reverter o merge commit na `development` volta o PR ao
  estado `dirty` anterior, sem tocar produção.

## Verification plan

- Automated checks: format:check, lint, build e suíte de UI completos;
  conferência de `minimatch` >= 11.0.25 no lockfile.
- Manual or visual evidence: diff de árvore contra `development` e contra
  `main`; preview do PR após a resolução.
- Validation lenses: analista de requisitos, PO, UI/UX e revisão de
  segurança local sobre a resolução.
- Approval gate: Caio autorizou resolver e publicar a resolução na branch
  head; merge e promoção seguem decisão dele.
