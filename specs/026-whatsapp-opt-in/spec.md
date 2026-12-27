# 026 — Avisos pelo WhatsApp, só com permissão da pessoa

## Problema
Hoje os avisos chegam pela central, notificação no aparelho e e-mail. Quem vive no
WhatsApp não recebe o aviso de vaga compatível onde realmente olha.

## Via legítima
Somente a API oficial da plataforma WhatsApp Business (Cloud API, da Meta).
Nada de automação de WhatsApp pessoal, bibliotecas não oficiais ou raspagem:
isso viola os termos e derruba o número.

Regras da plataforma que moldam o desenho:
- Só recebe quem deu opt-in explícito para este remetente e estes avisos.
- Fora da janela de 24h aberta pela pessoa, só modelo (template) aprovado
  antes pela Meta. A rodada diária é iniciada pelo app: sempre template.
- Cobrança por mensagem entregue, por categoria e país do número. Aviso de
  vaga é utilidade; código de confirmação é autenticação.
- Opt-out precisa ser honrado onde ele chegar, inclusive respondendo no
  próprio WhatsApp.

## Requisitos
1. Canal desligado por padrão. Ninguém recebe sem ligar, informar o número,
   marcar o consentimento explícito e confirmar um código enviado àquele
   número (prova de que o número é da pessoa).
2. Consentimento guardado com data e versão do texto aceito. Número cifrado
   no banco, como o resto dos dados pessoais; na tela, só mascarado.
3. Revogação em um toque na aba Notificações e respondendo PARAR (ou sair/cancelar/
   stop) no WhatsApp, via webhook com assinatura conferida.
4. Sem spam: entra na mesma rodada diária dos outros canais (dias úteis, hora
   escolhida, tipos ligados), uma mensagem por rodada, cursor por canal para
   não repetir vaga já avisada. Falha do canal não afeta os outros.
5. Sem configuração completa do provedor no servidor — envio **e** retorno
   do opt-out — o canal não aparece como disponível e ninguém entra na
   rodada por ele (igual ao e-mail sem chave). Prometer PARAR sem o retorno
   ligado seria promessa vazia.
6. Erros para a pessoa são genéricos: nunca nomeiam provedor, variável,
   modelo ou detalhe interno. Número e código nunca vão para log.
7. Limites de pedidos no opt-in e na confirmação do código; código expira em
   10 minutos e aceita no máximo 5 tentativas. Teto de códigos por número de
   destino somando contas, e quem respondeu PARAR fica 7 dias sem receber
   código de novo. Falha deste canal pago não trava os outros nem repete de
   hora em hora: o dia dele é dado por encerrado.

## Fora do escopo
- Criar a conta comercial, o número e os modelos na Meta: é passo do dono da
  instalação (conta, verificação e cobrança são dele). O código lê a
  configuração do ambiente e fica desligado até ela existir.
- Conversa de mão dupla, respostas automáticas e envio manual.
- Kafka (segue fora, por decisão anterior).

## Modelos a aprovar na Meta (texto de referência)
- Autenticação (código): modelo de autenticação padrão com botão de copiar
  código; parâmetro: o código.
- Utilidade (vagas): "JobPulse: {{1}} vaga(s) que combinam com você:
  {{2}}. Abra o app para ver e preparar sua candidatura. Responda PARAR
  para não receber mais."
- Utilidade (resumo): "JobPulse: seu resumo de hoje está pronto. Abra o app
  para ver. Responda PARAR para não receber mais."
