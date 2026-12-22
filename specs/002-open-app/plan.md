# 002: Plano

> Substituído em parte pela spec 003: hoje o site é React, servido pela Vercel, e a versão do Claude sai de `npm run build:claude`.

- **Um código, dois lugares.** `docs/` é servido como está pelo GitHub Pages. `npm run artefato` tira o manifesto, o service worker e a política própria, que o Claude não usa.
- **Módulos por responsabilidade.** `util.js` puro e testado no Node; `ia.js` com uma interface só (`texto`, `json`); `dados.js` imita o banco do Claude sobre IndexedDB.
- **Chat Completions**, por ser o formato comum aos serviços. Sem SDK.
- **Navegação por endereço** (`#vaga-id`), para o botão voltar do celular funcionar.

## Descartado

- *Framework de interface:* traria montagem e dependências para uma tela que cabe em um arquivo.
- *PDF.js por CDN:* incluído no projeto para funcionar sem internet e sem depender de terceiros.
- *Servidor HTTP local para outras IAs:* abriria uma porta no computador; o kit por stdio resolve.
