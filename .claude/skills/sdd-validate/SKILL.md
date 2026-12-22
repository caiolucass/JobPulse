---
name: sdd-validate
description: Confere a implementação contra a spec, requisito a requisito, com evidência.
disable-model-invocation: true
---

# Validar

1. O agente `validator` recebe só a spec e o repositório, sem o histórico da implementação.
2. Para cada requisito, `validation.md` registra: passou, falhou ou não verificado; a evidência (comando e saída, ou arquivo:linha); a data.
3. Confira também a constituição e os limites do `AGENTS.md`.
4. Falha vira tarefa nova em `tasks.md` e volta para `/sdd-implement`.

"Não verificado" é um resultado honesto. "Parece certo" não é evidência.
