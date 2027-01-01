# Validação - Spec 055

## Evidência

- Lint, formatação, `build` e `build:claude`: verdes.
- `npm run test:ui`: 268 de 268 na rodada final, com 21 testes em `estados-055.spec.js` e 247 nos outros arquivos. Dos 15 primeiros escritos para esta spec, 9 falhavam no código anterior; os demais não passaram por essa prova.
- Cores das telas paradas comparadas com a versão anterior, em 8 telas, 3 temas e 2 larguras: nenhuma diferença.
- Medição de contraste com o CSS no formato de produção, nos três temas, em 1440 e 390 px: 126 combinações de mensagem e 110 cenários por tema (erro de entrada, servidor fora, busca, análise, candidatura, diálogos, avisos).
- Clique em cada controle no tema claro (1440 e 390 px) e 936 medidas com o mouse em cima.

Requisito 7, acrescentado depois (captura do Caio de 2027-01-01):

- Procura por palavra partida em 10 telas, 13 larguras (320 a 2560 px), letra padrão, letra muito grande e inglês: 390 combinações.

Requisito 8, também de captura do Caio de 2027-01-01:

- O rastro do mouse não foi reproduzido aqui, em 15 combinações de desenho gráfico e escala de tela. A causa vem da captura: riscos de 1 pixel, sempre na borda do ponto. Falta conferir no computador onde apareceu.
- O teste da spec 048 esperava o ponto grande numa área vazia, contra o texto da própria spec. Foi corrigido.

Teste instável corrigido: `descricao-analise.spec.js` lia posições em momentos diferentes da animação de entrada e falhava cerca de 1 vez em 30, também no código anterior a esta spec. Agora lê tudo no mesmo instante e passou 100 vezes seguidas.

## O que a medição ainda aponta e não é defeito

- Botões de "Adicionar vaga" abaixo da rolagem do diálogo: conferidos um a um depois de rolar.
- Textos medidos enquanto a busca mudava a página de lugar: medidos de novo com a busca terminada.

## Tropeços

- A primeira correção só funcionava no modo dev. O teste sobre o site compilado pegou.
- A segunda escurecia botões e campos que estavam certos. O escopo foi reduzido às caixas com defeito.

## Não conferido

- Firefox, Safari em aparelho real e servidor Java nesta rodada.
- O clique em cada controle, nos temas escuro e de alto contraste, rodou antes da redução do escopo e com o CSS do modo dev. Depois dela, esses temas foram cobertos pelos cenários e pelas mensagens.
- Os agentes `tester` e `validator` não foram chamados, e não há `plan.md` nem `tasks.md`.
