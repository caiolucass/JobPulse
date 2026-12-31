# Validação - Spec 054

- `npm run lint`, `npm run format:check`, `npm run build` e `npm run build:claude`: verdes.
- `npm run test:ui`: 175/175, com 9 testes novos em `frontend/tests/visual-054.spec.js`.
- Varredura de 18 telas e estados em 3 temas e 4 larguras (1440, 768, 390 e 320): sem overflow, sem texto cortado e sem contraste abaixo do mínimo.

## Testes antigos alterados

Só os que fixavam o visual trocado: bandeiras no idioma (a referência não tem), arte da entrada em quadro, fundo atrás das métricas e o primeiro cartão da lista sem marca de seleção.

## Limites

- Testado com o servidor simulado da suíte; back-end e kit não mudaram.
- Navegador da validação: Chromium. Safari e Firefox não foram testados.
- Publicação depende da aprovação do Caio pelas capturas.
