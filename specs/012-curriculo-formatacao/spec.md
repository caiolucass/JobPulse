# Currículo completo: formatação ao salvar

Pedido do Caio: arrumar a formatação do currículo no campo "Currículo completo" quando for salvar.

## Causa

Salvar gravava o texto exatamente como digitado/colado. A organização em títulos e
listas só aparecia na prévia ("Ver formatado") e, ao clicar "Editar texto", o
rascunho era reescrito e marcado como não salvo — a pessoa precisava salvar de
novo para a formatação valer, e o que estava gravado (conta, career-ops, PDF)
continuava cru.

## Regras

- Ao salvar, o currículo é formatado uma vez e é essa versão que fica gravada,
  aparece na prévia, volta no campo ao editar, vai para o career-ops e alimenta
  o PDF/LaTeX.
- Formatar é idempotente: salvar de novo não muda nada nem duplica conteúdo.
- Nenhuma palavra some nem é inventada. Texto já em Markdown mantém títulos,
  listas (inclusive subitens e listas numeradas), negrito e ordem; só espaços,
  quebras repetidas e marcadores são acertados.
- Texto puro colado (ex.: de PDF) é organizado em títulos e listas pela regra
  que já existia, com a trava de manter todas as palavras.
- A prévia mostra exatamente o que salvar vai gravar.
- "Editar texto" mostra o texto gravado, sem reescrever o rascunho nem marcar
  alteração não salva só por abrir o editor.
