# Plano — spec 048

Base: `development` em `0593426`, branch local
`feat/design-thejaneiro`. Sem push/PR/merge.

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
