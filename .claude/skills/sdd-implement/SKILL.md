---
name: sdd-implement
description: Implementa as tarefas de um plano aprovado, uma por vez, com teste primeiro.
disable-model-invocation: true
---

# Implementar

Para cada tarefa aberta em `tasks.md`, na ordem:

1. Passe ao agente `implementer` a tarefa, o requisito e os arquivos envolvidos.
2. Teste falhando, código mínimo, teste passando, `npm test` inteiro verde.
3. Marque a tarefa. Descobriu algo que muda a spec? Pare e leve à pessoa.

Pronto quando não houver tarefa aberta e `npm test` passar.
