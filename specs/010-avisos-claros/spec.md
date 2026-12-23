# Avisos claros: preferências, instalação guiada e diagnóstico

## Problema

O aviso existia (sino/central, som com o app aberto, notificação com o app
fechado vibrando, e-mail diário), mas a pessoa não sabia: o que chega e quando,
o que cada liga/desliga faz, por que um aviso pode não chegar, nem qual é o
próximo passo quando a permissão está bloqueada ou o app não está instalado.
A vibração não era configurável, e o som desligado só valia com o app aberto.

## Requisitos

1. Ajustes → Avisos diz, em linguagem simples, o que chega (vagas que combinam
   com o perfil, dias úteis de manhã; se nada combinar, não chega) e que tudo
   fica na central de Avisos.
2. Preferências claras por canal e tipo: notificação neste aparelho, e-mail
   nos dias úteis, som ao chegar aviso e vibrar ao chegar aviso. Som e
   vibração valem com o app aberto e são pedidos ao aparelho com o app
   fechado; a escolha fica guardada neste aparelho.
3. Onde o aparelho manda, a tela diz sem prometer o impossível: volume, modo
   silencioso, Não Perturbe e permissões do aparelho têm a palavra final, e
   alguns aparelhos (como o iPhone) ignoram o pedido de vibração do site.
   Limite da plataforma: aviso silencioso não pode pedir vibração, então som
   desligado também tira a vibração do aviso fechado; com o app aberto, vibra.
4. Quando a notificação depende de instalar (iPhone/iPad fora da Tela de
   Início) ou o navegador não recebe, o guia de instalação aparece dentro do
   painel de Avisos, com os passos deste aparelho e o passo seguinte: abrir
   pelo ícone novo e voltar para ligar.
5. Diagnóstico simples na tela ("Por que um aviso pode não chegar?"), em ordem
   de importância, com próximo passo para cada caso: permissão bloqueada,
   falta instalar, navegador sem notificação, notificação desligada, nenhum
   canal ligado, e-mail desligado ou indisponível, app não instalado, som ou
   vibração desligados, e o aparelho decidindo som/vibração. Textos do
   diagnóstico em pt-BR e EN no domínio; a tela usa o idioma do app.
6. Erro para a pessoa continua genérico, sem detalhe interno. Nada sensível
   no repositório. Sem Kafka e sem mudança no servidor: a preferência de som
   e vibração é deste aparelho, como a inscrição da notificação já era.

## Fora do alcance da plataforma (registrado, não prometido)

- Escolher o toque/som do aviso com o app fechado: o site só pede som ou
  silêncio; o toque é do aparelho.
- Garantir vibração no iPhone pelo site: o pedido pode ser ignorado.
- Aviso silencioso vibrando com o app fechado: a plataforma não aceita os
  dois pedidos juntos.
- Preferência por tipo de vaga ou horário do resumo: hoje só existe um tipo
  de aviso do servidor (vaga compatível) e o teste manual; um segundo tipo
  pede mudança no servidor e fica para o backlog.
