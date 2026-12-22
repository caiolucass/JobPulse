---
name: sdd-plan
description: Transforma uma spec aprovada em plano técnico e lista de tarefas.
disable-model-invocation: true
---

# Plano

1. Leia a spec. Requisito ambíguo volta para `/sdd-spec`.
2. Escreva `plan.md`: abordagem, arquivos tocados, alternativas descartadas com o motivo, falhas esperadas e como cada uma aparece para a pessoa.
3. Escreva `tasks.md`: tarefas pequenas e verificáveis, na ordem de dependência, cada uma citando o requisito e o teste que a prova.
4. Confira contra a constituição. Violação exige mudar o plano, não a constituição.

Pronto quando todo requisito tiver ao menos uma tarefa e toda tarefa apontar para um requisito.
