# 028 — Currículo completo duplicando e sem atualizar

Relato de Caio em 28/12/2026: o conteúdo do "Currículo completo" estava
duplicando e não sendo atualizado.

Causa: importar um arquivo de currículo colava o texto novo no fim do
atual, com separador. O campo passava a ter as duas cópias e, na geração,
a leitura corta o recomeço — ou seja, valia a cópia antiga e a nova nunca
atualizava nada.

- Importar arquivo (PDF, .md ou .txt) **substitui** o currículo do campo,
  como rascunho: só vale ao salvar, e a mensagem diz isso. Importar o
  mesmo texto de novo continua mantendo uma cópia só.
- Currículo já salvo com a cópia nova colada no fim da antiga é limpo ao
  formatar/salvar: o recomeço (separador da importação antiga + nome da pessoa de novo) com 70%+
  das palavras em comum e tamanho parecido é reconhecido como cópia e
  fica só a mais recente, a do fim. Ao salvar, a tela avisa que a cópia
  antiga duplicada foi removida.
- Anexo ou seção nova com palavras próprias depois de separador não é
  cópia e fica. Nenhuma palavra da cópia que fica muda.
- Sem mudança no servidor, no formato gravado nem em mensagens de erro.
