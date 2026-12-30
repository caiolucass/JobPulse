# Plano — spec 048

Base: `development` em `0593426`, branch
`feat/design-thejaneiro`.

Fluxo SDD: Specify (`spec.md`) → Plan (este arquivo) → Tasks
(`tasks.md`) → Build (implementação e refinamentos locais) →
Verify (testes, capturas e quatro lentes em `validation.md`) →
Deploy (push e PR somente para `development`, após aprovação do
Caio pelas capturas; sem merge/promoção).

## Estado atual inspecionado

- Código, testes e caminho de entrega conferidos na base
  `development` `0593426`: front React com camadas históricas de
  CSS das specs 032–047, testes Playwright de design/acessibilidade
  e entrega por branch → PR para `development` → promoção do Caio.
- Restrições confirmadas: sem backend/banco/migração, sem ativos da
  referência, sem dados reais e sem merge/promoção pelo agente.

## Abordagem

1. **Camada visual nova no fim de `frontend/src/ui/app.css`**
   (spec 048), valendo sobre as camadas históricas 032–047 sem
   apagar o histórico: tokens preto/creme/rosa/azul/amarelo/taupe
   por tema, tipografia, header, botões, campos, cards, listas,
   detalhe/análise, currículo, ajustes, avisos, guia, instalar,
   tutorial, diálogos, toast, cookie e rodapé.
2. **Componentes novos pequenos** em `frontend/src/ui/components/`:
   cursor-ponto com lerp, menu overlay, marquee tipográfico,
   régua de progresso e título editorial reutilizável. Sem
   biblioteca nova de animação: CSS + `requestAnimationFrame` com
   cleanup; Motion continua nas entradas existentes.
3. **Entrada editorial** em `EntryLayout`: hero com arte própria
   de pulso (SVG/CSS), título misto, marquee, passos numerados em
   linhas-marquee, faixa azul e cards contornados, mantendo o
   formulário e os provedores atuais.
4. **Fontes livres**: `@fontsource-variable/archivo-narrow` e
   `@fontsource-variable/playfair-display` (OFL-1.1),
   auto-hospedadas; licença registrada no README.
5. **Testes**: atualizar os testes de design que afirmavam a
   linguagem anterior (specs 042/043) para a spec 048 e adicionar
   `frontend/tests/design-thejaneiro.spec.js` cobrindo paleta,
   menu overlay/teclado, cursor, marquee, menos movimento,
   320 px e estrela amarela. Rodar lint, format check, build e a
   suíte de UI.
6. **Validação**: lentes separadas de analista de requisitos, PO,
   UI/UX e pen-tester local; aplicar achados no escopo, rerodar
   testes afetados e retomar capturas.
7. **Capturas**: página inteira, desktop e mobile, claro/escuro/
   alto contraste, de todas as telas/estados alterados, com
   fixtures fictícias, fora do repositório.

8. **Refinamento e correção:** aplicar o refinamento pedido pelo
   Caio (“Refina mais antes do PR” e menu com ícones espaçados),
   corrigir defeitos achados na inspeção das capturas, rerodar
   testes/lentes e recapturar antes de pedir aprovação final.
9. **Deploy aprovado:** conferir `development`/`main`, PRs
   abertos, árvore limpa e ausência de segredos; publicar a
   branch e abrir PR somente para `development`, acompanhando os
   checks sem mergear nem promover.

## Alternativas consideradas

- **Biblioteca nova de animação:** rejeitada; CSS +
  `requestAnimationFrame` com cleanup cobre cursor, marquee e
  parallax sem peso nem risco novo.
- **Reescrever o CSS histórico:** rejeitada; camada nova no fim de
  `app.css` preserva comportamento e reduz regressão, com testes
  geométricos travando menu/overlay/mobile.
- **Preloader, cards pinados horizontais, smooth-scroll imposto e
  pílula flutuante:** rejeitados por atrasar login/tutorial, brigar
  com teclado/leitor de tela ou cobrir ações reais.

## Riscos e modos de falha

- Vazamento de seletores do header para o overlay: mitigado com
  classe própria da nav principal, isolamento do overlay e testes
  geométricos de sobreposição/links vivos.
- Contraste em cortes azul/preto e acentos cortados: mitigado com
  lentes de UI/UX/analista, axe/contraste 7:1 e capturas nos três
  temas.
- Lista longa de vagas sem sticky no desktop: trade-off aprovado
  nas capturas, registrado em `validation.md`.

## Migração e rollback

- Migração: nenhuma; mudança só de front, fontes livres e docs.
- Rollback: reverter o PR/commit da spec 048 em `development`
  antes da promoção, ou commit de reversão se já promovido pelo
  Caio. Nenhum dado precisa ser migrado de volta.

## Plano de verificação

- Automático: `format:check`, `lint`, `build`, `test:ui` e checks
  do PR.
- Visual: capturas de página inteira desktop/mobile em
  claro/escuro/alto contraste e preview da Vercel do PR.
- Lentes: analista de requisitos, PO, UI/UX e pen-tester local.
- Gate de aprovação: capturas refinadas aprovadas pelo Caio antes
  do push/PR; merge/promoção fora deste plano.
