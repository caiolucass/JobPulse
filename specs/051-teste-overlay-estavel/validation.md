# Validation — Spec 051

## Critérios de aceitação

- Teste alvo repetido: antes da correção, 5 falhas em 10
  repetições (`--repeat-each=10`, workers 2), todas com timeout
  esperando o diálogo "Menu principal" e tela final logada com o
  menu fechado. Depois: 20/20 (10× overlay logado desktop + 10×
  overlay mobile/320px).
- Suíte de UI completa: 156 passaram, 1 falhou
  (`descricao-analise.spec.js`, instabilidade já conhecida de
  outra frente; isolado passou 2/2 em seguida). Nenhuma falha do
  overlay na suíte.
- Checks do PR #114 após publicar: todos verdes no head
  `0153b2f` (abaixo); `mergeable_state` saiu de `unstable` para
  `clean`.
- Diff final: só `frontend/tests/design-thejaneiro.spec.js`
  (+8 linhas) e documentação desta spec; produto inalterado, sem
  capturas novas porque nenhuma tela muda.

## Causa raiz (provada)

"Abrir menu" existe na tela de verificação de sessão
(`EntryLayout`, itens públicos) e na tela principal logada
(`Navigation`). O teste clicava logo após o `goto`, sem esperar a
sessão confirmar; quando o clique caía na verificação, o overlay
público abria e desmontava ao entrar a tela principal (estado
`open` é local do `MenuOverlay`), e o diálogo nunca voltava.
Prova determinística: atrasando `/api/me` em 1,5s num teste de
reprodução descartável, o clique durante a verificação abriu o
overlay com item "Entrar" e ele sumiu quando a navegação principal
apareceu. Correção: esperar `.barra nav a` visível (só existe na
tela logada) antes de clicar, nos dois testes logados de overlay.
Sem sleep, sem retry, sem timeout maior, sem assertion removida.

## Testes executados

- Antes: alvo `--repeat-each=10` → 5 passaram, 5 falharam.
- Reprodução determinística com `/api/me` atrasado → passou
  (provou a corrida); arquivo de reprodução removido, não entra
  no repo.
- Depois: `-g "overlay logado" --repeat-each=10` → 20/20.
- Arquivo `design-thejaneiro.spec.js` completo → 10/10.
- Suíte UI completa → 156/157, única falha em
  `descricao-analise.spec.js` (outra instabilidade conhecida;
  isolado 2/2). Registrada, fora do escopo desta spec.
- `format:check`, `lint` e `build` verdes.
- Backend/kit sem arquivo alterado; evidência é o CI do PR #114.

## Lentes de validação

- Analista de requisitos: aprovado; causa e camada certas,
  critérios atendidos, outros cliques em "Abrir menu" são da tela
  pública já sincronizada pelo título.
- PO: aprovado; resolve o ruído sem mudar o que o Caio vê, escopo
  limpo, decisão do merge continua dele.
- UI/UX: aprovado sem bloqueantes; nenhuma cobertura visual
  mascarada, sinal de espera correto também no mobile.
- Revisão de segurança local: aprovado sem achados; sem segredo,
  dado pessoal ou assertion de segurança removida.

## Achados

- Corrigidos: corrida de sincronização nos dois testes logados de
  overlay (desktop e mobile/320px).
- Trade-off aceito: nenhum de comportamento.
- Débito restante: instabilidade de `descricao-analise.spec.js`
  na suíte cheia (falhou 1×, isolado passou), frente própria se o
  Caio quiser.

## Decisões e desvios

- Corrigir no teste, não no produto: abrir o menu público durante
  a verificação é comportamento válido da entrada; o teste é que
  queria o menu logado sem esperar a tela logada.

## Aprovação e Deploy

- Aprovação recebida: Caio, 2026-12-30, "Endurece o teste
  instável do overlay". Publicar na `development` autorizado;
  merge do PR #114 e promoção não.
- Branch e head: `development` em `0153b2f` (correção + esta
  spec, sobre `a2a8bd2`).
- Pull request: #114, `development` → `main`, aberto, sem
  conflito.
- Checks no head `0153b2f`: success em frontend, backend,
  image, kit (ubuntu-24.04), kit (windows-latest), dependencies,
  codeql (actions), codeql (javascript-typescript),
  codeql (java-kotlin), CodeQL e Vercel Preview Comments;
  `check` (Production check) skipped, porque só roda após deploy
  de Production, não em PR.
- Preview: https://jobpulse-git-development-cafoxs-projects.vercel.app
  (Vercel Preview Comments success).
- Produção: `main` em `9774e4f`, inalterada.
- Decisão restante do Caio: mergear o PR #114 quando quiser.
