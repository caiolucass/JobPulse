# 002: Validação (22/12/2026)

Feita por quem implementou. Rode `/sdd-validate` para um olhar independente.

| Req. | Resultado | Evidência |
|---|---|---|
| R7 | parcial | `test/ia.test.mjs` com servidor HTTP local no formato da OpenAI; falta uma chave real |
| R8 | parcial | Chromium: service worker ativo e app abrindo sem rede; falta aparelho físico |
| R9 | passou no automático | axe 4.14, regras WCAG 2.2 AA e boas práticas: zero violação em 36 telas (6 tamanhos e temas × 6 telas); falta leitor de tela real |
| R10 | passou | `S1`, `S2`, `S3` e `R7` nos testes; tentativa de script em vaga e em resposta da IA não executou |
| R11 | passou | Chromium: apagar, desfazer, baixar e importar |
