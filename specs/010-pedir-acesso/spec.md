# Pedir acesso sem abrir a porta

## Problema
Quem ainda não foi liberado só vê a tela de entrada e não tem caminho para pedir
acesso. Hoje depende de falar com quem convidou, fora do app.

## Requisitos
1. Na tela de entrada, quem não entrou pode pedir acesso com nome, e-mail e
   motivo curto. Textos simples em pt-BR e EN.
2. Pedir não libera nada: só o dono aprova ou recusa, em Ajustes → Quem pode
   entrar (painel visível só para o dono, conferido no servidor a cada pedido).
   Aprovar libera o e-mail na hora; recusar não libera.
3. A resposta para quem pede é sempre a mesma (mesmo status e corpo) para
   e-mail novo, já liberado, já com pedido pendente, recusado há pouco ou
   campo armadilha preenchido: nada enumera quem já tem acesso, e nenhum texto
   revela como liberar nem detalhe interno.
4. Proteção contra abuso: limite por endereço nas rotas abertas, teto diário
   global de pedidos novos, teto de pendentes, um pendente por e-mail, espera
   após recusa, campo armadilha (honeypot) e validação de tamanho/formato.
5. Pedido novo avisa o dono na central de notificações (se a conta do dono já
   existe), apontando para Ajustes. Sem conta do dono ainda, o pedido espera
   no painel.
6. Nome, e-mail e motivo ficam cifrados no banco; a busca por e-mail usa um
   resumo com chave, sem guardar o e-mail em claro. Pedidos decididos e
   pendentes velhos são apagados depois de 90 dias.
7. Erros genéricos, com código traduzido na tela nos dois idiomas.
