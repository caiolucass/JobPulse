# Validação

- Novos testes de injeção em `test/guardrails.test.mjs` (8): vaga hostil não
  fecha a marca `<vaga>`, não finge `<system>` nem papel `system:` e perde
  caractere invisível nos três pedidos; perfil delimitado e neutralizado;
  ordem escondida vira alerta em pt-BR e texto comum de vaga não alerta;
  resposta fora do formato não entra e campo de ação (`acao: "enviar"`,
  `status: "enviada"`) é descartado na normalização; evidência sem prova no
  currículo base vira "falta" com lacuna registrada e nota 5 não convive com
  lacuna; candidatura com número/tecnologia sem prova entra para conferir e
  pretensão/disponibilidade/regime ficam para a pessoa; alerta do currículo
  junta ordem da vaga e ordem ecoada na resposta; a regra vai como instrução
  de sistema nos formatos OpenAI e Anthropic.
- `npm test` (kit): 77 testes, 76 passam, 1 pulado (integração com
  career-ops real, sem `CAREER_OPS_HOME` neste ambiente).
- Front: `npm run lint`, `npm run format:check` e `npm run build` verdes;
  testes de tela (Playwright) `npm run test:ui`: 64 passam.
- Back-end: sem Java/Maven neste ambiente; `ChatProtocolTest` ganhou os casos
  da instrução de sistema nos dois formatos e roda na pipeline do PR
  (`mvn verify` no job backend). Nenhuma rota nova foi criada.
- Nenhum dado pessoal, chave ou `.env` nos arquivos novos; os exemplos dos
  testes são fictícios.
