# Plan — Spec 051

## Estado atual inspecionado

- `development` em `a2a8bd2`, `main`/produção em `9774e4f`; PR #114
  aberto, sem conflito, `unstable`.
- Teste alvo em `frontend/tests/design-thejaneiro.spec.js`: após
  `page.goto('/#vagas')` clica direto em "Abrir menu" e espera o
  diálogo "Menu principal". O teste irmão de grade uniforme espera
  `.barra nav a` visível antes de medir; o de overlay mobile/320px
  também clica sem esperar.
- `MenuOverlay` é montado em dois lugares com o mesmo rótulo
  "Abrir menu": `EntryLayout` (entrada e verificação de sessão,
  itens públicos) e `Navigation` dentro de `MainScreen` (logado).
  O estado `open` é local do componente: trocar de tela desmonta o
  overlay aberto e monta outro fechado.
- `App` mostra `CheckingEntry` (que usa `EntryLayout`) enquanto
  `checkingEntry`, e `MainScreen` depois que a sessão confirma
  (spec 049). A janela da corrida é entre o `goto` e a confirmação.
- Playwright: timeout 60s, retries 1 só em CI, workers 2 — o retry
  de CI já existia e mesmo assim o job falhou, ou seja, a corrida
  se repetiu nas duas tentativas daquele run.

## Abordagem

1. Reproduzir: rodar o teste alvo repetido (isolado, `--repeat-each`)
   e registrar falhas. Se não falhar isolado, reproduzir a corrida
   de forma determinística atrasando a resposta de sessão no
   `fakeServer` via rota própria do teste de reprodução (script
   descartável fora do repo), provando que clicar durante a
   verificação abre o overlay público e ele some ao confirmar.
2. Corrigir a sincronização: antes de clicar em "Abrir menu" nos
   testes logados, esperar um estado que só existe na tela
   principal — a navegação principal visível (`.barra nav a`, como
   o teste de grade já faz) ou o título da página de vagas. Isso é
   espera por estado observável, sem tempo fixo.
3. Se a reprodução mostrar defeito de produto (ex.: overlay público
   aberto durante a verificação é comportamento indesejado para
   quem usa), avaliar correção mínima de produto e registrar aqui
   antes de aplicar. A princípio, abrir o menu público durante a
   verificação é comportamento válido da entrada; o defeito é do
   teste, que quer o menu logado.
4. Validar: repetições do alvo, arquivo completo, suíte UI,
   format/lint/build e as quatro lentes.
5. Publicar na `development` via snapshot (só teste + docs),
   acompanhar checks do PR #114 até o fim.

## Alternativas consideradas

- **Aumentar timeout do `expect`:** não resolve; o diálogo não
  volta sozinho depois de desmontado. Rejeitada.
- **Retry no teste:** mascara a corrida e mantém o ruído.
  Rejeitada.
- **`waitForTimeout` após o goto:** tempo arbitrário, frágil nos
  dois sentidos. Rejeitada.
- **Clicar de novo se o diálogo não aparecer:** transforma o teste
  em tentativa-e-erro e pode clicar no botão errado. Rejeitada.
- **Esperar a tela logada (escolhida):** determinística, usa o
  mesmo sinal que outro teste do arquivo já usa.

## Riscos e modos de falha

- A espera nova pode passar na tela errada se o seletor existir na
  entrada: `.barra` só existe em `MainScreen` (a entrada usa
  `.barra-topo` sem `nav`); conferir no DOM das duas telas.
- Publicar na `development` dispara nova rodada de checks; frontend
  e image já foram cancelados uma vez sem commit novo — se
  cancelarem de novo, nomear como cancelamento, não falha.
- Snapshot só aceita UTF-8 sem deleções: a correção é edição de
  teste + docs novos, cabe no snapshot.

## Migração e rollback

- Sem migração. Rollback é reverter o commit na `development`; o
  produto não muda se a causa for só sincronização.

## Plano de verificação

- Automatizado: repetições do alvo antes/depois, arquivo
  `design-thejaneiro.spec.js` completo, suíte UI completa,
  `format:check`, `lint`, `build`.
- Evidência: contagens registradas em `validation.md`; diff
  mostrando que só teste/docs mudaram (se for o caso).
- Lentes: analista, PO, UI/UX e revisão de segurança local.
- Gate: publicar na `development` está autorizado pelo Caio;
  merge do #114 e promoção continuam decisão dele.
