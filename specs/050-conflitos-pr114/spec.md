# Spec 050 — Conflitos do PR #114 (development → main)

Pedido do Caio (2026-12-30): "arrume os conflitos" do PR #114.
Autoriza resolver e publicar a resolução na branch `development`.
Não autoriza mergear o PR #114 nem promover para `main`/PRD.

## Contexto

- **Problema:** PR #114 (`development` → `main`) com
  `mergeable_state: dirty`. A base comum é `d7a4887` (spec 046 em
  produção). A `main` avançou só com o squash da spec 047
  (`9774e4f`, 3 arquivos). A `development` já tinha a mesma spec 047
  (`acc9467`, árvore idêntica nos 3 arquivos) e depois as specs 048
  (redesign The Janeiro, PR #112) e 049 (conta lembrada, PR #113).
- **Pessoa afetada:** o dono, ao promover `development` para PRD.
- **Resultado desejado:** PR #114 mergeável, com a árvore final igual
  à `development` aprovada (048 + 049) e sem perder a spec 047 que
  já está em produção.
- **Por que agora:** promoção travada pelos conflitos.

## Requisitos

- Resolver os conflitos mesclando a `main` atual na `development`,
  arquivo a arquivo, sem `ours`/`theirs` cego em massa.
- Preservar: redesign 048, conta lembrada 049, spec 047, estrela
  amarela de favorito, tutorial obrigatório, acesso aberto,
  admin/usuário comum sem lista para comum, PT-BR/EN,
  claro/escuro/alto contraste, erros genéricos.
- Nenhuma mudança de comportamento além da resolução.
- Sem segredo, `.env`, dado pessoal ou ferramenta local no repo
  público.

## Critérios de aceitação

- Dado o merge local de `main` em `development`, quando os conflitos
  são resolvidos, então a árvore de produto é idêntica à da
  `development` aprovada (`git diff` vazio nos arquivos de produto).
- Dado o PR #114 após a publicação da resolução, quando o GitHub
  recalcula, então `mergeable_state` não é mais `dirty` e os checks
  do PR rodam sobre a árvore resolvida.
- Dada a produção, quando a resolução é publicada, então `main`/PRD
  continua inalterada até o dono mergear o PR #114.

## Comportamento preservado

- Tudo que as specs 047, 048 e 049 entregaram, sem reabrir decisão
  visual ou de comportamento já aprovada.

## Fora de escopo

- Mergear o PR #114 ou promover para `main`/PRD.
- Apagar branches, corrigir duplicações antigas de documentação ou
  qualquer débito fora dos arquivos conflitantes.

## Restrições e riscos

- **Segurança/privacidade:** repo público; resolução não pode trazer
  segredo nem dado pessoal.
- **Operação:** publicar merge commit exige rota que preserve os
  dois pais; snapshot de arquivos do conector cria commit de um pai
  só e não torna a `main` ancestral da `development`.

## Evidência exigida

- Lista de arquivos conflitantes e decisão em cada um.
- `git diff` da árvore resolvida contra `development` e contra
  `main`.
- format:check, lint, build e suíte de UI; backend/kit nomeados
  para o CI se não rodarem localmente.
- Lentes de analista de requisitos, PO, UI/UX e revisão de segurança local.
- Estado do PR #114 e checks após a publicação, sem confundir PR
  mergeável com produção.

## Decisões abertas

- Merge do PR #114 e promoção para PRD: do Caio.
