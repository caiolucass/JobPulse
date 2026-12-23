# Tarefas

- [x] Mapear onde o app monta pedidos e consome respostas (front, kit, MCP, back-end) e o que já existia (AGENTS.md, skills, ADR 0003, marcação `<vaga>`, normalização, conferir de fatos do currículo)
- [x] `domain/guardrails.js`: regra de sistema, delimitação/neutralização, detecção de ordem escondida, validação de formato e de fatos
- [x] `domain/prompts.js`: blocos `<vaga>`, `<curriculo_base>` e `<perfil>` neutralizados; lacuna nomeada nos três pedidos
- [x] `infrastructure/aiProviders.js` (front e kit) e back-end (`ChatProtocol`): regra como instrução de sistema nos formatos OpenAI e Anthropic
- [x] `application/assistant.js`: formato estrito, fatos conferidos, alerta de ordem escondida também sem IA e na resposta colada; `alertas` gravado e mostrado nas abas de currículo e candidatura
- [x] Kit: `salvar_curriculo` devolve `conferir`; MCP: instruções do servidor e descrições das ferramentas que gravam com a regra
- [x] Testes de injeção novos (`test/guardrails.test.mjs`) e expectativas atualizadas (`test/ai.test.mjs`, `ChatProtocolTest`)
- [x] Suítes afetadas verdes (kit, front lint/format/build/UI, back-end) — evidência em `validation.md`
- [ ] Revisão da pessoa (PR sem merge)
