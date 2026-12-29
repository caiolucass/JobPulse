# 042 — Front na linguagem do My-Portfy

Caio rejeitou os redesigns anteriores ("muito ruim/horrível/tudo torto"),
apontou que até o destaque amarelo da estrela de favorito tinha sumido e
mandou copiar o front do My-Portfy
(github.com/dev-Pedrod/My-Portfy, dev-myportfy.netlify.app).
Copiamos a **linguagem visual** (cores, formas, fontes, composição);
nenhum código, texto ou asset da referência entra no repositório.

## O que foi copiado da referência

- **Paleta**: primário verde menta `#a0f3d0`, hover `#5cebae`,
  secundário carmesim `#dc143c` (perigo/contadores), `darkBlue`
  `#101522` (base do tema escuro e do painel de entrada), preto
  `#1b1b1b`, branco, cinzas `#6a6a68`/`#dddddd`/`#efefef`/`#fcfcfc`.
  O menta vira a cor de ação primária (botão menta, texto preto);
  o roxo sai da interface e fica só onde é marca: o selo da logo
  (ícone 5) — desenho intacto, sem trocar a logo aprovada.
- **Fontes**: Montserrat (texto/interface) e Open Sans (títulos),
  variáveis, self-hosted em `frontend/src/ui/fonts/` (latin +
  latin-ext, licença OFL creditada ao lado), substituindo a Inter.
  Sem fonte externa: CSP e funcionamento offline intactos.
- **Login/cadastro**: fundo claro, formulário centrado (máx. ~40rem
  de respiro, padding generoso), campos **pill** (raio 5rem, borda
  2px preta), botão primário pill menta com hover `#5cebae`, links
  sublinhados. Painel lateral em `darkBlue` com destaque menta,
  como o hero escuro da home da referência.
- **Shell logado**: sai a sidebar escura/neutra; entra a **navbar
  branca no topo** da referência (borda inferior cinza, links com
  hover verde e sublinhado menta de 3px no item atual, como o
  NavLink dela). No celular, navbar superior fina + menu inferior,
  como o NavbarBottom da referência. Justificativa: é a composição
  da área logada da referência (topo + colunas de conteúdo), e o
  conteúdo ganha a largura que a sidebar comia.
- **Feed de vagas**: fundo cinza claro `#efefef`, cartões brancos
  borda 1px `#dddddd` raio 0,5rem e padding generoso (o cartão de
  post da referência), funil em pills, hover verde.
- **Escala generosa**: títulos maiores em Open Sans, espaçamentos
  largos, botões pill em todo o app (referência usa pill em login,
  home e ações).

## Estrela de favorito amarela (restaurada)

Favoritada = estrela **preenchida amarela** `#ffc107` com contorno
`#b97e00` e brilho (drop-shadow), visível no claro e no escuro;
não favoritada = contorno neutro. O botão passa a emitir
`aria-pressed` com o estado (o CSS antigo esperava esse atributo e
ele nunca era emitido — era por isso que o destaque tinha sumido).
O filtro **Favoritas fica sempre visível** no funil, mesmo zerado
(sem contador 0), como decidido na spec 037.

## Desvios conscientes (acessibilidade e marca)

- Verde menta é claro demais para texto sobre branco: texto/links/
  foco usam um verde escuro derivado (`#05603a` no claro, menta no
  escuro) para manter WCAG AA; o menta puro fica em fundos de ação
  com texto preto, como na referência.
- Tema escuro: escada a partir do `darkBlue #101522` (a referência
  não tem dark mode); acentos claros, estrela amarela brilhando.
- Alto contraste, forced-colors, reduced-motion, 320px, alvos de
  44px, PT-BR/EN, relógio clicável, tutorial obrigatório e login
  Google/GitHub/conta pessoal: comportamento intacto, só a roupa muda.
- Logo 1 (wordmark com pulso) + ícone 5 (selo roxo) mantidos; o
  "Pulse" do wordmark acompanha o verde de ação no claro/escuro.
- Textarea não vira pill (ilegível); raio generoso de 1,25rem com a
  mesma borda de 2px.

## Aceitação

- Capturas novas (login desktop/mobile, vagas desktop/escuro/mobile
  com estrela amarela visível, detalhe, currículo, ajustes,
  tutorial) conferidas visualmente, nada torto/cortado/sobreposto.
- Testes de design/geometria atualizados para a nova composição
  (navbar no topo, tokens novos) sem enfraquecer acessibilidade;
  lint, prettier, build e suítes design/entrada/acessibilidade/app
  verdes.
- Validação dos agentes locais (analista de requisitos, PO, UI/UX)
  registrada em `validation.md`, com nota honesta.
- Só local: sem push/PR/merge até o Caio aprovar pelas capturas.
