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
   no repositório. Sem Kafka: a preferência de som e vibração é deste
   aparelho, como a inscrição da notificação já era.

## Fora do alcance da plataforma (registrado, não prometido)

- Escolher o toque/som do aviso com o app fechado: o site só pede som ou
  silêncio; o toque é do aparelho.
- Garantir vibração no iPhone pelo site: o pedido pode ser ignorado.
- Aviso silencioso vibrando com o app fechado: a plataforma não aceita os
  dois pedidos juntos.
- Minuto exato do resumo: o agendamento entrega dentro da hora escolhida,
  não no minuto. A tela diz "perto das Xh, dentro daquela hora".

## Tipos e horário escolhidos pela pessoa (servidor)

7. Tipos configuráveis guardados na conta, cifrados como o resto:
   **vaga que combina** (ligado por padrão, como antes), **currículo pronto**
   e **resumo do dia mesmo sem novidade** (desligados por padrão, para não
   mudar o comportamento de quem já usa). Sem linha guardada, vale o padrão;
   a migração só cria a tabela, sem tocar nos dados existentes.
8. Horário do resumo escolhido pela pessoa (hora cheia), no fuso detectado
   neste aparelho. A chamada da rodada chega de hora em hora (24 agendamentos
   diários, um por hora, dentro do limite do plano) e o servidor só roda para
   quem está na hora escolhida, em dia útil no fuso dela, uma vez por dia.
   A tela é honesta: chega perto da hora escolhida, dentro daquela hora.
   Quem nunca rodou roda na próxima chamada; falha não marca o dia e a
   próxima chamada tenta de novo.
9. Currículo pronto avisa nos canais ligados (notificação e e-mail) e entra
   na central, com texto nosso: do app só vem qual vaga, para abrir no lugar
   certo. Resumo sem novidade também entra na central, uma vez por dia.
10. Toque do aviso fechado é do aparelho: o site só pede som ou silêncio e a
    tela diz isso. No iPhone/iPad, a tela detecta o aparelho e explica que a
    vibração pedida pelo site pode ser ignorada, sem depender dela para avisar.

## Deploy: registro de imagens cheio

O preview do PR desta frente falhou no push da imagem do backend:
"repository has reached the maximum allowed number of images". Não é o
agendamento de hora em hora nem o tamanho do build: cada deploy guarda uma
imagem nova do backend e o registro do plano gratuito encheu com os previews
das frentes paralelas. Correção: apagar imagens antigas no registro
(Sandboxes → Container Registry, mantendo a de produção) e redeployar.
Prevenção na branch: commit só de documentação (`docs/`, `specs/`, `*.md`)
não gera deploy nem imagem nova (`ignoreCommand` no `vercel.json`).
