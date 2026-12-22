---
name: sdd-test
description: Completa a cobertura de testes por requisito, com casos de borda.
disable-model-invocation: true
---

# Testar

1. O agente `tester` monta a tabela requisito × teste. O nome do teste começa pelo requisito (`R4 ...`).
2. Cubra para cada requisito: caminho feliz, entrada vazia, falha externa (rede, career-ops ausente) e texto hostil vindo de vaga.
3. Rode `CAREER_OPS_HOME=... npm test`. A integração não pode aparecer como pulada.

Pronto quando nenhum requisito estiver sem teste. Teste que não falha com o código quebrado não conta.
