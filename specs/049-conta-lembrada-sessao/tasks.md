# Tarefas — Spec 049

## Specify

- [x] Confirmar problema, requisitos, critérios de aceite, exclusões e
      evidência em `spec.md`.

## Plan

- [x] Inspecionar estado atual e registrar abordagem, riscos,
      migração e rollback em `plan.md`.
- [x] Recheck remoto: `development`, `main`, PRs abertos e branch
      remota, sem duplicidade.

## Build

- [x] Adaptar a correção à `development` atual em branch própria, sem
      misturar com o redesign (spec 048).
- [x] Preservar acesso aberto, tutorial obrigatório,
      admin/usuário comum, PT/EN e três temas.
- [x] Testes de tela dos cinco estados.
- [x] Achados das lentes aplicados (frase offline, guia na espera,
      sync confere o dono, tutorial fecha ao travar, migração do
      formato antigo, foco na entrada, espera longa).

## Verify

- [x] Format, lint, build e suíte de UI completa verdes.
- [x] Critérios de aceite conferidos contra a evidência.
- [x] Quatro lentes validadas e achados do escopo aplicados.
- [x] Capturas de página inteira dos estados (32 PNGs).

## Deploy

- [x] Publicar a branch e abrir PR somente para `development` (#113).
- [x] Acompanhar checks e corrigir falhas da branch (lint do
      marquee após merge com o redesign).
- [x] Registrar resultado e decisão restante em `validation.md`.
- [ ] Sem merge e sem promoção para `main`/PRD.
