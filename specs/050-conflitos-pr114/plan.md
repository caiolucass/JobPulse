# Plan — Spec 050

## Estado atual inspecionado

- `development` em `c8f0095` (spec 049 mergeada, PR #113; checks
  finais do #113 verdes, Production check skipped em PR).
- `main` em `9774e4f` (squash da spec 047, PR #111).
- Base comum `d7a4887`. `main` × base: só 3 arquivos da spec 047
  (`frontend/src/ui/app.css`, `frontend/tests/dark-bugs.spec.js`,
  `specs/047-dark-botoes-rodape-curriculo/spec.md`).
- Os mesmos 3 arquivos em `acc9467` (spec 047 na `development`) são
  idênticos aos da `main`. Depois, a spec 048 acrescentou a camada
  editorial no fim de `app.css` e atualizou as cores esperadas em
  `dark-bugs.spec.js`; a spec 049 não toca esses arquivos.

## Abordagem

- Clone limpo, `git merge origin/main` na `development` local para
  reproduzir o conflito.
- Conflitos reproduzidos em 2 arquivos:
  - `frontend/src/ui/app.css` (content): lado `development` é a
    camada da spec 048 acrescentada depois do bloco da spec 047,
    que já é idêntico nos dois lados; lado `main` é vazio nesse
    trecho. Resolução: manter o lado `development`.
  - `frontend/tests/dark-bugs.spec.js` (add/add): os dois lados
    criaram o teste da spec 047; o lado `development` já espera as
    cores da paleta 048 (amarelo/preto, folha `#141414`/creme), o
    lado `main` espera as cores My-Portfy. Resolução: manter o lado
    `development`, que é o que combina com a árvore aprovada.
- Resultado: árvore resolvida idêntica à `development` nos arquivos
  de produto; só esta spec 050 entra como documentação.
- Publicação: merge commit com dois pais (`development` + `main`).
  O snapshot do conector GitHub cria commit de um pai só, sem
  histórico local, e não resolve a ancestralidade; por isso a
  publicação do merge commit foi feita pelo editor de conflitos do
  GitHub, gerando `81fe2bd` ("Merge branch 'main' into
  development", pais `c8f0095` e `9774e4f`). A árvore de produto de
  `81fe2bd` é idêntica à de `c8f0095` (`git diff` vazio). Esta spec
  050 é publicada depois, só documentação, na `development`.

## Alternativas consideradas

- Reestruturar a árvore para o merge de três vias ficar limpo sem
  merge commit (mover a camada 048 para outro arquivo e tratar o
  teste add/add): rejeitada, cria débito e risco visual só para
  contornar a ferramenta.
- Aceitar o lado `main` nos conflitos: rejeitada, apaga o redesign
  aprovado e volta as cores antigas.
- Snapshot da árvore resolvida sobre a `development`: rejeitada
  como resolução, porque sem o segundo pai o GitHub continua
  calculando o mesmo conflito de três vias.

## Riscos e falhas

- Publicar só a documentação sem o merge commit pode parecer
  resolvido sem estar; `validation.md` registra o estado exato.
- Se `development` ou `main` avançar antes da publicação, refazer a
  reprodução e conferir os heads de novo.

## Migração e rollback

- Sem migração de dados. Rollback da resolução é não mergear o
  PR #114; a produção não muda nesta passada.

## Plano de verificação

- `git diff` árvore resolvida × `development` (produto vazio) e
  × `main` (só 048/049/050).
- Frontend: format:check, lint, build, suíte de UI completa.
- Backend/kit sem arquivos alterados: CI do PR é a evidência.
- Quatro lentes: analista de requisitos, PO, UI/UX e revisão de
  segurança local.
- Sem capturas novas se a árvore de produto for idêntica à
  aprovada; a prova é o diff vazio.
