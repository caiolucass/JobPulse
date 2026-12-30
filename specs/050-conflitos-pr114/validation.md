# Validation — Spec 050

## Critérios de aceitação

- Árvore resolvida × `development`: diff vazio nos arquivos de
  produto; só entram os 4 arquivos desta spec e 1 linha em
  `specs/README.md` (merge local reproduzido em 2026-12-30).
- PR #114 mergeável: resolução publicada pelo editor de conflitos
  do GitHub em `81fe2bd` ("Merge branch 'main' into development",
  pais `c8f0095` e `9774e4f`); `git diff c8f0095 81fe2bd` vazio,
  ou seja, árvore de produto idêntica à `development` aprovada.
  `mergeable_state` saiu de `dirty` para `blocked` (checks em
  andamento) e depois `unstable` (check frontend falho, abaixo) —
  sem conflito.
- Produção inalterada: `main` em `9774e4f` na conferência inicial.

## Testes executados

- Frontend, em 2026-12-30, na árvore resolvida: `format:check`,
  `lint` e `build` verdes.
- Suíte de UI completa: 156 passaram e 1 falhou
  (`design-thejaneiro.spec.js`, overlay logado) na rodada cheia; o
  mesmo teste passou isolado em seguida, e a árvore é idêntica à da
  `development` cujos checks do PR #113 ficaram verdes — tratado
  como instabilidade, registrado aqui sem esconder.
- `dark-bugs.spec.js` isolado: 2/2 verdes.
- Kit (`npm test` na raiz): 118 passaram, 1 pulado, 0 falhas.
- Backend sem arquivo alterado nesta resolução; no CI do PR #114
  (head `81fe2bd`) o job backend passou.
- Checks do PR #114 no head `81fe2bd`: success em backend, image,
  kit (ubuntu-24.04), kit (windows-latest), dependencies,
  codeql (actions), codeql (javascript-typescript),
  codeql (java-kotlin), CodeQL e Vercel Preview Comments;
  `check` (Production check) skipped, porque só roda após deploy
  de Production, não em PR; **frontend failure**.
- Falha do frontend investigada: localmente, na mesma árvore,
  format:check/lint/build verdes e suíte de UI 156/157, com a
  única falha no mesmo teste de overlay logado da spec 048
  (`design-thejaneiro.spec.js:124`, timeout esperando o diálogo
  "Menu principal" após clicar em "Abrir menu"); isolado, o teste
  passou em uma execução e falhou em outra. A árvore é idêntica à
  da `development` cujos checks do PR #113 ficaram verdes, então
  é instabilidade pré-existente do teste da spec 048, fora do
  escopo desta resolução de conflitos — registrada aqui, sem
  correção nesta passada. A publicação desta documentação dispara
  nova rodada de checks no PR #114.

## Evidência

- Conflitos reproduzidos: `frontend/src/ui/app.css` (content) e
  `frontend/tests/dark-bugs.spec.js` (add/add).
- Causa: base comum `d7a4887`; `main` só tem o squash da spec 047;
  `development` já tinha a spec 047 idêntica e depois 048/049.
- Sem capturas novas: a árvore de produto é idêntica à aprovada nas
  capturas das specs 048/049; a prova é o diff vazio.

## Lentes de validação

- Analista de requisitos: aprovado com ressalvas de evidência e
  publicação pendentes, não da árvore resolvida.
- PO: resolução aprovada localmente; entrega só conclui com o merge
  commit publicado e checks do PR #114 verdes.
- UI/UX: aprovado, sem regressão visual; nada visual novo para
  aprovar neste merge.
- Revisão de segurança local: aprovado com ressalva de texto,
  corrigida nesta spec antes da publicação; nenhum achado no
  produto.

## Achados

- Corrigidos: os dois conflitos, mantendo o lado `development`
  depois de conferir os dois lados arquivo a arquivo; menção à
  lente de segurança ajustada nos documentos públicos.
- Trade-off aceito: nenhum de comportamento.
- Débito restante: instabilidade do teste de overlay da spec 048
  (falhou no CI do PR #114 e localmente, passou isolado em outra
  execução); endurecer esse teste é frente própria.

## Decisões e desvios

- Manter o lado `development` nos dois arquivos porque o bloco da
  spec 047 já é idêntico nos dois lados e a spec 048 é a camada
  aprovada por cima dele.
- Não reestruturar a árvore para contornar a limitação do snapshot;
  isso criaria débito visual/teste sem necessidade do produto.

## Aprovação e Deploy

- Aprovação recebida: Caio, 2026-12-30, "arrume os conflitos" do
  PR #114. Sem merge do #114 e sem promoção.
- Branch e head: `development` em `81fe2bd` após a resolução
  publicada pelo editor de conflitos do GitHub; esta spec 050
  entra depois, só documentação, na mesma branch.
- Pull request: #114, `development` → `main`, aberto, sem
  conflito (`blocked` com checks rodando, depois `unstable` pela
  falha de instabilidade do frontend).
- Checks: listados acima; só o frontend falhou, pela
  instabilidade do teste de overlay da spec 048.
- Preview: Vercel Preview Comments success no PR #114.
- Produção: `main` em `9774e4f`, inalterada.
- Decisão restante do Caio: mergear o PR #114 (promoção para
  PRD) quando quiser; se o frontend voltar a falhar no mesmo
  teste, é a instabilidade registrada, não a resolução.
