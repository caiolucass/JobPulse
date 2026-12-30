# Spec 048 — design The Janeiro no JobPulse inteiro

Pedido do Caio (2026-12-30): copiar o design inteiro de
`thejaneiro.ag` para o JobPulse, incluindo as animações do mouse.
A referência vale como especificação de linguagem visual e de
interação. Código, textos, imagens, vídeos, logotipos, símbolo,
ilustração, mapa, métricas e fontes proprietárias da referência não
são reutilizados; conteúdo, ilustração e implementação são do
JobPulse.

## Contexto

- **Problema:** o JobPulse tinha linguagem visual própria, mas o
  Caio pediu a linguagem editorial e as animações de mouse da
  referência aplicadas ao site inteiro, sem perder o produto.
- **Pessoa afetada:** quem usa o JobPulse para encontrar vagas,
  preparar currículo/candidatura e enviar por conta própria,
  incluindo pessoa comum, usuária logada e admin.
- **Resultado desejado:** todas as telas com a mesma linguagem
  preto/creme/rosa/azul/amarelo, tipografia editorial, menu em
  tela cheia, marquees e mouse animado acessível.
- **Por que agora:** decisão visual do Caio em 2026-12-30, com
  aprovação pelas capturas antes de qualquer PR.

## Requisitos

1. **Linguagem em todas as telas.** Entrada/login/cadastro/recuperar/
   código, shell/header/menu/footer, vagas/lista/detalhe/análise,
   currículo, ajustes, notificações/avisos, administração, guia,
   instalar e tutorial obrigatório usam a mesma linguagem: preto
   `#090909`, creme `#FFF8DB`, rosa `#F7AAE0`, azul saturado próximo
   de `#0069A6`, amarelo de ação próximo de `#FFB81C` e taupe
   secundário. Claro, escuro e alto contraste continuam existindo;
   o escuro é o mais próximo da referência, o claro usa creme como
   base com cortes pretos/azuis e o contraste preserva 7:1.
2. **Tipografia-assinatura.** Títulos em sans condensada extra-bold
   em caixa alta, com palavra ou trecho em serifada itálica rosa
   sobreposta quando o título é editorial; eyebrows e metas em
   caixa alta com tracking; botões em caixa alta. Fontes livres
   auto-hospedadas: Archivo Narrow Variable e Playfair Display
   Variable (OFL-1.1), mantendo Montserrat/Open Sans no corpo.
3. **Shell da referência.** Header fixo enxuto com marca, tagline
   central em caixa alta no desktop, idioma, tema/conta e botão
   circular creme que abre menu overlay azul em tela cheia, com
   itens gigantes numerados em rosa, hover rosa-claro com leve
   skew, contato/ajuda no canto e fechar circular. O menu fechado
   fica fora da ordem de Tab; o aberto prende o foco, fecha com
   Esc e devolve o foco ao botão. No celular, a navegação inferior
   existente continua para uso com uma mão e o overlay continua
   disponível pelo header.
4. **Entrada editorial.** Hero preto em tela cheia no desktop com
   ilustração própria abstrata de pulso/linhas de sinal, título
   gigante misto, bloco curto à direita e CTA amarelo que vira
   creme no hover; marquee tipográfico gigante; passos numerados
   em linhas-marquee que ficam rosas no hover; seção azul de
   métricas do produto sem inventar números de mercado; cards
   contornados. O formulário de entrada continua alcançável sem
   rolagem desnecessária no celular e sem bloquear quem já tem
   conta.
5. **Mouse.** Cursor-ponto rosa complementar com lerp/atraso,
   coexistindo com o cursor nativo, expandindo translúcido sobre
   interativos e recolhendo sobre a ação principal; parallax leve
   de poucos pixels no elemento gráfico de pulso; hovers de CTA,
   seta em círculo, cards e linhas-marquee. Touch,
   `prefers-reduced-motion`, a preferência de menos movimento do
   app e `forced-colors` desativam cursor/parallax. Listeners e
   `requestAnimationFrame` têm cleanup.
6. **Scroll.** Entradas fade+subida curta; régua lateral segmentada
   de progresso; cards/faixas com deslocamento horizontal ligado
   ao scroll onde não prejudica a tarefa; fundos em cortes secos
   preto/creme/azul. Sem smooth-scroll imposto: a rolagem nativa
   continua, para não brigar com teclado, leitor de tela e testes.
   Marquee decorativo pausa no hover/foco e some com menos
   movimento.
7. **Sem preloader bloqueante.** A abertura equivalente é o hero
   editorial com entrada animada e indicador de scroll; nada atrasa
   login, tutorial ou uso.
8. **Produto preservado.** Funcionalidades, rotas, permissões e
   dados não mudam. Usuário comum nunca vê Administração nem lista
   de usuários/e-mails, na tela e no servidor. Tutorial obrigatório
   por ação, PT-BR/EN, estrela amarela de favorito, erros genéricos
   e acessibilidade WCAG 2.2 AA/ABNT NBR 17225 continuam. Mobile
   sem overflow, inclusive 320 px, alvos de 44 px e textos longos
   sem quebra ruim.

## Critérios de aceitação

- Dada qualquer tela do app, quando ela abre em claro, escuro ou
  alto contraste, então usa a linguagem da spec sem texto cortado,
  sobreposição ou overflow, inclusive em 320 px.
- Dado o header logado, quando a pessoa navega, então os ícones do
  menu têm tamanho e espaçamento uniformes, o badge não desloca o
  item e o menu azul abre com foco preso, Esc e foco devolvido.
- Dada a entrada, quando a pessoa usa mouse, então cursor-ponto,
  marquee, linhas de passos e hovers respondem sem esconder o
  cursor nativo; em touch/menos movimento/forced-colors, o
  movimento decorativo desliga.
- Dada uma usuária comum, quando ela entra, então não vê
  Administração nem lista de usuários/e-mails, e o servidor segue
  recusando esses dados.
- Dado o tutorial obrigatório, quando uma conta nova ou antiga sem
  conclusão entra, então ela só usa o site após cumprir as ações
  reais dos quatro passos.
- Dadas as capturas refinadas aprovadas, quando o Deploy acontece,
  então a branch vai em PR somente para `development`, sem merge
  nem promoção para `main`/PRD.

## Comportamento preservado

- Rotas, dados, permissões, autenticação, busca de vagas, análise,
  currículo, notificações, PT-BR/EN e estrela amarela de favorito.
- Nunca enviar candidatura automaticamente e nunca inventar fatos.
- Erros para a pessoa continuam genéricos, sem detalhe interno.

## Restrições e riscos

- **Segurança/privacidade:** repositório público; sem `.env`,
  currículo, contato, chaves ou dados reais em código, testes ou
  capturas. Links do menu passam por allowlist interna.
- **Acessibilidade/localização:** WCAG 2.2 AA/ABNT NBR 17225,
  contraste 7:1 no alto contraste, foco visível, alvos de 44 px,
  PT-BR/EN e rótulos longos sem quebra ruim.
- **Performance/compatibilidade:** fontes livres auto-hospedadas,
  animação com cleanup e sem layout thrash, mobile/desktop e
  320 px.
- **Operação:** sem backend, banco ou migração; publicação só em
  `development` após aprovação visual.

## Evidência exigida

- Testes de design/geometria/acessibilidade e suíte de UI verdes,
  além de format check, lint e build.
- Capturas de página inteira de todas as telas alteradas,
  desktop/mobile e claro/escuro/alto contraste, com fixtures
  fictícias.
- Lentes de analista de requisitos, PO, UI/UX e pen-tester local.
- PR para `development` com checks e preview registrados em
  `validation.md`, sem confundir PR aberto com produção.

## Decisões abertas

- Nenhuma para abrir o PR: o Caio aprovou nas capturas a lista de
  vagas desktop sem sticky, o eco dos passos, o rodapé gigante nas
  internas, utilitárias só com ícone e logo/ícone recoloridos.
- Merge em `development` e promoção para `main`/PRD seguem decisão
  do Caio.

## Fluxo SDD

1. **Specify:** esta spec, a partir do pedido e da inspeção da
   referência.
2. **Plan:** `plan.md`, com abordagem, componentes, testes,
   validação e capturas.
3. **Tasks:** `tasks.md`, incluindo implementação, refinamento
   pedido pelo Caio, correção dos defeitos das capturas e
   publicação aprovada.
4. **Build:** implementação local na branch
   `feat/design-thejaneiro`, sem mudar backend, dados ou regras.
5. **Verify:** testes, capturas de página inteira e lentes de
   analista, PO, UI/UX e pen-tester local, registrados em
   `validation.md`.
6. **Deploy:** após aprovação do Caio pelas capturas refinadas,
   push da branch e PR somente para `development`. Merge e
   promoção para `main`/PRD são do Caio.

## Fora do escopo

- Merge e promoção para `main`/PRD.
- Backend, banco, autenticação e regras de negócio.
- Ativos, textos ou identidade da referência.
