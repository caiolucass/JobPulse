# Validação — Spec 049

## Critérios de aceite

- Verificação segurada sem dados: teste de tela da mesma sessão.
- Sessão encerrada sem cópia: teste de tela com retorno da sessão.
- Outra pessoa sem cópia anterior: teste de tela de troca de conta.
- Sem resposta/sem internet escondida: testes de servidor fora e de
  fila pendente enviada quando a conexão volta.
- Guia público sem dados: teste de tela do guia com conta lembrada.

## Testes executados

- Reprodução sintética antes da correção (2026-12-27): com conta
  lembrada, sessão encerrada e confirmação segurada, vagas da cópia
  local apareciam.
- Adaptação à `development` atual (`0593426`) em 2026-12-30.
- `format:check`, `lint` e `build` verdes (aviso pré-existente de
  chunk > 500 kB).
- Suíte de UI: 146/147 na rodada completa, com 1 falha de
  instabilidade em `descricao-analise.spec.js` que passou na
  reexecução isolada (2/2); rodada anterior teve 4 falhas de
  motion/notifications sob carga paralela, todas verdes na
  reexecução (25/25). Testes novos da spec: 11/11 verdes.

## Evidência

- 32 capturas de página inteira em
  `~/workspace/jobpulse-conta-lembrada-capturas-atual/` (fora do
  repositório): verificando, confirmada, sessão encerrada, sem
  internet, guia público e entrada normal, desktop/mobile e
  claro/escuro/alto contraste, dados fictícios, conferidas
  visualmente.

## Lentes de validação

- Analista de requisitos: aprovado com ressalvas; tutorial reaberto
  e migração do formato antigo corrigidos e testados.
- PO: aprovado para PR com ressalvas não bloqueantes; frase offline,
  guia na espera, consistência documental e trade-off no PR aplicados.
- UI/UX: 7,5/10 aprovado com correções mínimas; foco na entrada,
  casca do guia durante a verificação, status em destaque, espera
  longa e título de instalar corrigidos e testados.
- Pen-tester local: não aprovado na primeira leitura por sync de aba
  antiga contaminando outra conta e tutorial reaberto; ambos
  corrigidos e testados, junto da chave do assistente na troca de
  conta. Resíduos menores registrados abaixo.

## Achados

- Corrigidos: vazamento da cópia local antes da confirmação; conta
  lembrada minimizada para só o e-mail; guia sem ação interna após a
  sessão cair; título da aba e foco na entrada.
- Trade-off aceito: sem resposta do servidor, a cópia fica escondida
  até confirmar; a fila pendente é preservada.
- Dívida restante: aba já aberta e ociosa pode demorar a travar com
  revogação em outro aparelho (fecha na próxima sincronização, que
  agora confere o dono antes de enviar/ler); inscrição push não é
  desfeita em expiração/revogação; sem conta lembrada, erro 5xx abre
  o modo local do aparelho (banco distinto, sem dados da conta).

## Decisões e desvios

- Spec renumerada de 025 para 049: 025 é dedup entre fontes e 048 é o
  redesign em paralelo. Decisão desta passada, sem mudar escopo.
- SDD completo aplicado antes de publicar, a pedido do dono em
  2026-12-30.

## Aprovação e Deploy

- Aprovação recebida: dono aprovou adaptar, capturar e abrir PR em
  2026-12-30 ("faça isso tb").
- Branch `fix/conta-lembrada-sessao-atual`, publicada sobre a
  `development` `0593426`; depois atualizada com a `development`
  `7670246` (redesign spec 048 mergeado pelo dono no PR #112).
- Pull request #113, somente para `development`:
  https://github.com/caiolucass/JobPulse/pull/113
- Checks: primeira rodada após o merge com o redesign falhou no
  lint (`Marquee` importado sem uso no Guia, resíduo da resolução do
  merge); marquee restaurado mantendo a trava de sessão e checks
  reacompanhados até o fim.
- Preview: não se aplica além do PR.
- Produção: sem merge e sem promoção nesta passada.
- Decisão restante do dono: merge na `development` e promoção.
