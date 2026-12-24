# Central de notificações, som e animação de sincronizar

> **Substituído** pelas specs 010-avisos-claros e 024. Histórico mantido; ver `specs/README.md`.

## Problema
O aviso que sai por notificação neste aparelho ou por e-mail some: não fica
histórico no app, não dá para saber o que chegou nem o que já foi lido em outro
aparelho. Também não há som quando chega aviso com o app aberto, e o botão
"Sincronizar agora" não mostra que está trabalhando.

## Requisitos
1. Toda notificação enviada pelo servidor (vagas compatíveis da rodada diária e
   o teste) fica guardada no histórico da conta, uma vez só por rodada, mesmo
   que saia por mais de um canal. Guardar no máximo as 100 mais recentes.
2. O sino de Avisos aparece no computador e no celular, com o número de não
   lidas (avisos do app + notificações do servidor). Abrir a central mostra o
   histórico, do mais novo para o mais velho, com lida/não lida.
3. Marcar uma como lida (ao abrir a vaga dela) e marcar todas como lidas valem
   para a conta, em qualquer aparelho. Uma conta nunca vê nem marca as
   notificações de outra; sem login, a rota recusa com erro genérico.
4. O conteúdo guardado é dado pessoal: vai cifrado no banco, como o resto, e
   some junto com a conta. Erro para a pessoa é genérico, sem detalhe interno.
5. Som próprio quando chega aviso novo com o app aberto, com preferência
   liga/desliga em Ajustes → Avisos (ligado por padrão neste aparelho). Com o
   app fechado, quem decide o som é o aparelho: a notificação do sistema não
   vai silenciada e pede vibração onde o aparelho aceita.
6. "Sincronizar agora" mostra animação enquanto sincroniza (ícone girando e
   texto "Sincronizando…"), sem animar para quem pediu menos movimento
   (`prefers-reduced-motion` ou a preferência do app).
7. Textos em pt-BR simples, alvos de 44 px, foco visível e contraste AA nos
   dois temas, como o resto do app.
