# Plano

- Motor sem modelo: `frontend/src/domain/offline/requirements.js`
  (negação, força do requisito), `offlineWriter.js` (pesos, avisos de
  anos/inglês/local, relevância sem palavras genéricas, candidatura
  honesta). `skillGap.js` herda a negação pelo mesmo agrupador.
- Modelo no navegador: `createBrowserAi` em
  `frontend/src/infrastructure/aiProviders.js` sobre `LanguageModel`
  (Prompt API), só quando `availability()` diz pronto; preparo/download
  só pelo teste explícito em `aiSettings.js`. Fonte `navegador` no
  `AiPanel`, sem chave. Ajuda do Ollama com a origem exata.
- MCP: `mcp/server.mjs` ganha escopos (`JOBPULSE_MCP_ESCOPO`), elicitação
  para `curriculo`/`escrita`/`ia`, validação de tipos e tamanhos, fila
  para escrita, erro sem caminho interno e as três ferramentas de
  leitura sobre o motor sem modelo. `careerOpsKit.js` declara elicitação
  e aprova no app (o clique é a aprovação).
- Docs: `docs/conectar-assistente.md` (pt-BR e EN), ADR 0008, README,
  system-design, `.env.example`, `.mcp.json` em leitura.
- Testes: `test/offline.test.mjs`, `test/ai.test.mjs`, novo
  `test/mcp.test.mjs` (escopo, elicitação aceita/recusada, injeção,
  validação), suíte do kit e telas.
