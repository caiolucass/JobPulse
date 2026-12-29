# 041 — Design premium (referências web/GitHub)

Caio rejeitou o visual atual ("horrível") e pediu procurar na net/GitHub
padrões de design frontend e libs React.

## Referências pesquisadas
- Linear/Vercel/Stripe/Raycast: canvas quase monocromático, sidebar um tom
  mais escura que o conteúdo, hairlines em vez de sombras, um acento só
  (seleção/CTA/foco), densidade alta, tipografia apertada com tracking
  negativo, números tabulares, raio pequeno (6-8px), motion 100-150ms.
  Fontes: github.com/donovinsims/agent-ui (spec Linear),
  github.com/CasualOffice/doc-hub (síntese SPA premium 2026).
- Libs React 2026: shadcn/ui (código próprio sobre Base UI/Radix) é o
  padrão para design system próprio; Base UI/Radix = primitivas headless;
  Mantine = kit completo sem Tailwind. Adotar shadcn inteiro exigiria
  Tailwind + reescrever componentes/testes; ganho visual vem dos tokens e
  da gramática, não da lib. Decisão: aplicar a gramática shadcn/Linear nos
  tokens CSS existentes + libs pontuais de alto impacto e baixo risco:
  Inter Variable (fonte, @fontsource-variable/inter) e Lucide
  (lucide-react, ícones consistentes 1.75px). Motion já existe.

## Mudanças
1. Tipografia Inter Variable, escala apertada, tracking negativo em títulos.
2. Tokens: fundo #fafafa/#0a0a0b, sidebar mais escura que canvas,
   hairlines, raios 6/8/10, sombras só em overlay.
3. Sidebar densa estilo Linear: linhas 36px, ativo neutro com indicador.
4. Vagas: header compacto, funil como segmented control único (sem barras
   pill gigantes), cartões-linha densos com hover, detalhe com hairlines.
5. Botões 40px raio 8, primário roxo sem glow; inputs hairline com foco anel.
6. Login: painel marca com gradiente sutil + grid, cartão hairline.
7. Dark: superfícies em escada, texto claro, acentos claros (pedido Caio).
8. Ícones Lucide no lugar dos SVG manuais onde houver equivalente.

## Critérios
- Capturas desktop/mobile/dark/login comparáveis às anteriores.
- Testes design/entrada/acessibilidade verdes; alvos 44px mantidos.
- Sem mudança de comportamento, textos ou contratos.
