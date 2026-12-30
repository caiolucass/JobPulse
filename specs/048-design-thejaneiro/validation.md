# Validação — spec 048

Branch `feat/design-thejaneiro`, base `development` `0593426`.
Fluxo SDD completo: Specify → Plan → Tasks → Build → Verify →
Deploy. A aprovação do Caio veio pelas capturas refinadas antes da
publicação; o Deploy é o PR #112 somente para `development`, sem
merge nem promoção para `main`/PRD.

## Testes executados (2026-12-30)

- `npm run format:check` — verde.
- `npm run lint` — verde.
- `npm run build` — verde (aviso pré-existente de chunk > 500 kB).
- `npm run test:ui` — **141/141 testes verdes**, incluindo o novo
  `frontend/tests/design-thejaneiro.spec.js` (paleta, menu overlay
  azul com foco preso/Esc, cursor rosa, marquee pausável, menos
  movimento, 320 px sem overflow, estrela amarela e Administração
  ausente para usuária comum) e a suíte de acessibilidade (axe,
  teclado, alto contraste 7:1, texto grande).

## Capturas

72 PNGs de página inteira em `~/workspace/jobpulse-thejaneiro-capturas/`
(fora do repositório), desktop e mobile, claro/escuro/alto contraste:
entrada login/cadastro/código/recuperar, menu overlay, hover/cursor,
vagas/detalhe/análise, currículo, notificações, ajustes,
administração fictícia, guia, instalar, tutorial passos 1–4 e EN.
Fixtures fictícias; nenhum dado real, e-mail real ou segredo.

## Lentes de validação (subagentes, só leitura)

- **Analista de requisitos:** cobertura estrutural aprovada; achados
  altos de contraste/foco (palavra editorial no claro, foco sobre
  superfícies escuras, alto contraste nas superfícies azuis) e
  duplicação no título do currículo foram corrigidos e retestados.
- **PO:** direção aprovável; defeitos altos (telas de retorno
  espremidas, PT/EN quebrado na entrada) corrigidos; pílula removida
  da tela do guia e depois de todo o app logado por cobrir ações.
- **UI/UX:** nota inicial 7,2/10 sobre as primeiras capturas; itens
  altos corrigidos depois (header em uma linha, ilustração do hero
  menor/atrás do título, coluna do formulário preenchida, abas de
  provedor sem corte, passos sem marquee fantasma, pausa do marquee
  fora do texto, menu creme com números amarelos, tutorial 320 px
  sem overflow, capturas do tutorial refeitas em fluxo real).
  Nota honesta pós-correções: ~8,5/10 — telas internas ainda são
  pilhas de cards na nova linguagem, sem cortes editoriais entre
  seções como a referência institucional.
- **Pen-tester local:** aprovado com ressalvas; nenhum achado
  crítico/alto/médio explorável. Foco escapando do menu após clique
  no fundo corrigido (armadilha completa + `inert` no fundo);
  cursor sem animar layout; parallax só sobre o hero; href do menu
  com allowlist interna. Sem XSS, sem segredos, sem ativos da
  referência; fontes OFL-1.1 auto-hospedadas.

## Decisões e desvios registrados

- **Sem preloader bloqueante** (requisito 7): abertura é o hero
  editorial animado.
- **Sem cards pinados com deslocamento horizontal ligado ao scroll:**
  prejudicaria lista/detalhe e o tutorial; ficam marquee tipográfico,
  linhas numeradas com hover rosa, régua segmentada e entradas
  fade+subida. Sem smooth-scroll imposto.
- **Pílula flutuante removida:** cobria ações reais (arquivar vaga,
  campos) nas capturas; a navegação já está no header, no overlay e
  na barra inferior mobile.
- **Logo/ícone recoloridos** para preto/creme/rosa (desenho aprovado
  mantido), incluindo ícone instalável e manifest — decisão a
  confirmar na aprovação.
- **Tagline central** só em telas largas na entrada/público; no app
  logado o header prioriza navegação em uma linha.
- Métricas da faixa azul são do processo (01/02/03/100%), sem número
  de mercado inventado. Nenhum texto, imagem, fonte ou código da
  referência foi reutilizado.

## Refinamento pós-capturas (2026-12-30, pedido do Caio)

Pedido: “Refina mais antes do PR” + “Arrume o menu, pq os ícones
estão mal espaçados”. Local, sem push/PR/merge.

- **Cortes editoriais internos:** cabeçalhos de borda a borda;
  Ajustes/Guia em blocos numerados alternando creme/azul/preto em
  uma coluna; Currículo com faixa azul numerada 01–05; Notificações
  em linhas numeradas + preferências em corte preto; Vagas com
  métricas reais (total sem arquivadas/combinam/favoritas, mesma
  base dos filtros), lista numerada sem cards, filtros com quebra,
  etapas em banda preta e requisitos numerados; Instalar em corte
  preto/azul com arte própria; tutorial sobre fundo editorial.
- **Entrada:** formulário mais largo, abas de provedor em grade
  geométrica, marquee com pausa integrada e fade, passos
  Encontre/Prepare/Envie como linhas-marquee gigantes numeradas com
  hover rosa, cards numerados com régua amarela.
- **Menu (pedido específico):** nav em grade de 5 colunas iguais,
  ícones de 22px uniformes em nav/utilitárias/hambúrguer/fechar,
  gap ícone→rótulo fixo, utilitárias 48×48 com gap de 8px, divisor
  e contorno visível, idioma com alvo de 44px, badge sobre o sino
  sem deslocar o item, overlay azul composto com arte de pulso,
  números rosa, hairlines, seta no hover/foco e ações
  Instalar/Código-fonte no rodapé. Teste geométrico novo trava a
  grade (`design-thejaneiro.spec.js`).
- **Correções das lentes:** contraste de textos/links/botões nos
  cortes azul/preto (com e sem Administração), campo de horário
  legível, demo do Guia sem colisão de classe `.destaque`,
  denominador único nas métricas de Vagas, IDs únicos de gradiente
  SVG, animação da arte finita (nada se mexendo após 5s).
- **Testes:** `format:check`, `lint` e `build` verdes;
  `test:ui` **142/142 verdes** (inclui acessibilidade axe,
  alto contraste 7:1, geometria do menu e 320px).
- **Capturas:** 75 PNGs em
  `~/workspace/jobpulse-thejaneiro-capturas-refinado/` — página
  inteira desktop/mobile, claro/escuro/alto contraste, overlay
  público e logado, vagas EN logado, tutorial 1–4 assentado.
  Fixtures fictícias, sem dados reais.
- **Lentes:** UI/UX **8,9/10** (era 8,5; menu aprovado na
  geometria); analista e PO pediram correções altas de
  legibilidade/evidência, aplicadas e recapturadas; pen-tester
  local aprovado em segurança, com dois médios de contraste
  corrigidos. Restam desvios deliberados (sem preloader
  bloqueante, sem cards pinados horizontais, sem smooth-scroll,
  sem pílula flutuante) e decisões para o Caio nas capturas:
  rodapé gigante nas telas internas e utilitárias só com ícone.

## Correção dos defeitos das capturas refinadas (2026-12-30)

Inspeção das capturas refinadas achou quatro defeitos; corrigidos
localmente, sem push/PR/merge, preservando a grade uniforme de
ícones do header pedida pelo Caio.

- **Overlay logado (causa raiz):** o overlay mora dentro do header
  e os seletores da navegação principal (`.barra nav …`) vazavam
  para ele — altura fixa de 60px sobrepondo os itens gigantes,
  badge absoluto encostado no rótulo e, no mobile,
  `position: fixed` de barra inferior jogando a lista para o fim
  da tela. O seletor de `inert` também casava com a nav do
  próprio overlay, deixando os links mortos. Correção: nav
  principal ganha classe própria (`.nav-principal`), o overlay é
  isolado com especificidade maior (itens com `min-height` e
  `line-height` que respeitam acentos/cedilha, ativo sublinhado
  só sob o nome, badge estático afastado, arte recuada e
  desvanecida, fundo transparente também no tema escuro) e o
  fundo do diálogo fica inerte por completo (main, rodapé, nav,
  atalhos, idioma, skip link, marca, botão do menu e “Entrar”
  público), com Esc/foco devolvido intactos.
- **Mobile vagas:** respiro de `main`/rodapé e
  `scroll-padding`/`scroll-margin` com `--barra` + safe-area
  garantem nada escondido atrás da barra inferior; título de
  vaga sem hifenização (`hyphens: none`), “SÊNIOR” inteiro.
  Capturas de viewport provam o uso real (lista e fim da página
  acima da barra); nas de página inteira a barra vai para o fim
  do documento, dentro do respiro reservado, sem o artefato de
  elemento fixo costurado no meio.
- **Desktop vagas:** lista sai do sticky com rolagem própria
  (`position: static; overflow: visible`) e o terceiro item
  aparece inteiro no fluxo; no tablet em duas colunas a lista
  fica presa abaixo do header. Métricas ganham fundo próprio e
  a arte de pulso fica menor, mais alta e mais transparente,
  sem passar atrás dos números. Trade-off registrado: com
  muitas vagas a página desktop fica longa e o detalhe não
  acompanha a rolagem — decisão para o Caio na aprovação.
- **Entrada:** marquee ganha janela com máscara de fade e o
  botão de pausa vira item flex em área reservada, fora do
  texto (vale também para o marquee do Guia); passos
  Encontre/Prepare/Envie mostram eco desvanecido em gradiente
  em vez de fragmento cortado seco, com contraste do eco acima
  de 3:1 (axe).
- **Equivalentes da varredura:** celebração do tutorial
  (`.festa`) volta a ser transparente — a camada editorial a
  tinha pintado de preto opaco em tela cheia, cobrindo os
  passos 3/4; avatar do detalhe da vaga não estica mais em
  oval; acento de “CURRÍCULO” visível na barra inferior;
  índice de Ajustes quebra em linhas no mobile em vez de
  cortar na borda; abas de provedor retangulares e uniformes;
  rótulos da demo do Guia com contraste de verdade.
- **Testes:** 6 testes geométricos novos em
  `design-thejaneiro.spec.js` (overlay desktop/mobile/320px sem
  sobreposição, badge afastado, links vivos e fundo inerte,
  lista no fluxo e métricas longe da arte, mobile sem conteúdo
  atrás da barra, pausa fora do texto, celebração
  transparente). `format:check`, `lint` e `build` verdes;
  `test:ui` **148/148 verdes**.
- **Capturas:** 83 PNGs em
  `~/workspace/jobpulse-thejaneiro-capturas-refinado2/` —
  página inteira desktop/mobile, claro/escuro/alto contraste,
  entrada (login/cadastro/código/recuperar/EN), vagas,
  detalhe/análise, currículo, ajustes, notificações, guia,
  instalar, administração fictícia, tutorial 1–4, menu público
  e logado nos três temas, hover/cursor e provas da barra
  inferior mobile. Fixtures fictícias, sem dados reais.
- **Lentes:** UI/UX aprovou com ressalvas fortes (7,5/10 na
  primeira leitura das capturas; os achados dela — tutorial
  preto, EN logado inválido, fundo do overlay escuro, avatar
  oval — foram corrigidos e recapturados); analista aprovou
  com ressalvas (vazamento residual de `overflow` e evidência
  desatualizada, ambos tratados); PO: pronto para mostrar, com
  os desvios nomeados (lista sem sticky no desktop, eco dos
  passos, índice de Ajustes em linhas) somados às decisões já
  pendentes (rodapé gigante nas internas, utilitárias só com
  ícone, logo/ícone recoloridos); pen-tester local aprovou sem
  achado crítico/alto/médio (inert completo aplicado).

## Critérios de aceitação × evidência

- **Todas as telas na linguagem, sem corte/sobreposição:** 83
  capturas refinadas de página inteira e testes geométricos de
  overlay/mobile/lista/marquee — atendido.
- **Menu com ícones uniformes e overlay acessível:** grade de 5
  colunas, teste geométrico, foco preso/Esc/devolução e links vivos
  — atendido.
- **Mouse/marquee acessíveis:** cursor-ponto com lerp, pausa fora
  do texto e desligamento em touch/menos movimento/forced-colors
  cobertos por testes — atendido.
- **Usuária comum sem Administração/lista:** teste de UI e servidor
  intocado — atendido.
- **Tutorial obrigatório por ação:** passos 1–4 capturados e
  suíte verde — atendido.
- **Deploy só para `development`:** PR #112, sem merge/promoção —
  atendido.

## Achados, trade-offs e dívida

- **Corrigidos:** contraste/foco, PT/EN da entrada, menu com
  ícones mal espaçados, overlay logado sobreposto e com links
  mortos, barra mobile cobrindo conteúdo, lista desktop cortada,
  marquee sobre o texto, tutorial pintado de preto e avatar oval.
- **Trade-offs aceitos pelo Caio nas capturas:** lista de vagas
  desktop sem sticky/rolagem própria, eco desvanecido nos passos,
  rodapé gigante nas internas, utilitárias só com ícone e
  logo/ícone recoloridos.
- **Dívida restante:** desvios deliberados sem preloader
  bloqueante, cards pinados horizontais, smooth-scroll imposto e
  pílula flutuante; camadas históricas de CSS seguem sob a camada
  da spec 048.

## Aprovação e Deploy SDD (2026-12-30)

- **Specify/Plan/Tasks:** `spec.md`, `plan.md` e `tasks.md` desta
  pasta, atualizados com refinamento, correção de defeitos,
  aprovação e publicação.
- **Build:** commits locais `eacc0e0` (design inteiro), `10664c9`
  (refinamento editorial e menu em grade uniforme) e `603073f`
  (overlay/lista/marquee sem sobreposição), sobre `development`
  `0593426`.
- **Verify:** `format:check`, `lint` e `build` verdes;
  `test:ui` **148/148**; 83 capturas refinadas de página inteira;
  analista, PO, UI/UX e pen-tester local aprovando após as
  correções, com desvios e decisões registrados acima.
- **Aprovação:** Caio aprovou pelas capturas refinadas em
  2026-12-30: “Aprovado, publica e abre o PR para development”.
- **Deploy:** branch `feat/design-thejaneiro` publicada e PR #112
  aberto somente para `development`:
  https://github.com/caiolucass/JobPulse/pull/112
- **Head/base:** head remoto da branch sobre base `development`
  `0593426`; commits locais `eacc0e0`, `10664c9`, `603073f` e docs
  SDD, publicados como commits do PR.
- **Preview:** Vercel Ready em
  https://jobpulse-git-feat-design-thejaneiro-cafoxs-projects.vercel.app
- **Produção:** inalterada; PR aberto não é produção. Sem merge e
  sem promoção para `main`/PRD; essa decisão continua do Caio.
- **Checks:** acompanhados no PR #112 até a conclusão; resultado
  final registrado no relatório de entrega e no próprio PR.
