# Tasks - Spec 053

## Specify

- [x] Confirmar PR #117, head/base, estado do PR #116, `development` e
      `main` antes de agir.
- [x] Reproduzir os conflitos em clone limpo e identificar a causa por
      arquivo.

## Plan

- [x] Registrar abordagem, alternativas, riscos e rollback neste plano.

## Build

- [x] Resolver `app.css`, `MouseFx.jsx` e `specs/README.md` mantendo o
      lado `development`.
- [x] Conferir o lockfile resolvido com `minimatch` 11.0.31.
- [x] Adicionar a linha da spec 053 em `specs/README.md`.
- [x] Comparar a árvore resolvida com `development` e com `main`.

## Verify

- [x] Rodar format:check, lint, build e suíte de UI completos.
- [x] Validar com analista de requisitos, PO, UI/UX e revisão de
      segurança local; aplicar achados do escopo.
- [x] Conferir o diff sem segredo, `.env`, dado pessoal ou menção a
      ferramenta local de segurança.

## Deploy

- [x] Publicar a resolução na `development` com merge commit de dois pais.
- [x] Recheck `mergeable_state`, checks por job, preview e produção.
- [x] Registrar o resultado e a decisão restante do Caio em
      `validation.md`.
