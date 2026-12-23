# Validação

- Kit: `npm test` — 96 passados, 1 pulado (integração real sem
  career-ops local), incluindo 5 testes novos de MCP (escopo padrão,
  elicitação recusada/aprovada, escopo liberado, validação, injeção),
  3 do motor sem modelo e 1 do modelo do navegador.
- Front: lint, format:check e build verdes; `tests/offline.spec.js`
  9/9, incluindo a opção do assistente do navegador com modelo falso.
- Não provado aqui: modelo real do Chrome (depende de aparelho), Ollama
  real a partir do site publicado e integração real com career-ops
  (teste pulado sem checkout local). MCP remoto segue fora, pelo limite
  descrito na spec.
