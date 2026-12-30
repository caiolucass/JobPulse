# Spec 049 — Conta lembrada só depois da sessão confirmada

## Contexto

- Problema: a conta lembrada neste aparelho abria a cópia local antes de
  o servidor confirmar a sessão. Quem pegasse o aparelho com a sessão já
  encerrada via vagas, currículo e avisos da conta anterior.
- Pessoa afetada: quem usa o JobPulse em aparelho compartilhado ou
  perde a sessão (revogação, expiração, troca de conta).
- Resultado desejado: a conta lembrada é só uma dica de qual cópia
  abrir; nenhum dado aparece antes da confirmação do servidor.
- Por que agora: correção pronta localmente desde 2026-12-27, aprovada
  pelo dono em 2026-12-30 para adaptar à `development` atual e abrir PR.

## Requisitos

- Na abertura com conta lembrada, nenhuma tela interna, vaga,
  currículo, aviso, e-mail da conta ou lista de administração aparece
  antes de o servidor confirmar a sessão.
- A conta lembrada guarda só o e-mail, como dica.
- Sessão confirmada para a mesma conta libera a cópia local e a
  sincronização atrás, sem esperar a carga.
- Sessão encerrada ou revogada cai na tela de entrada, sem mostrar a
  cópia local. A cópia e as mudanças pendentes continuam guardadas.
- Sessão de outra conta não mostra a cópia da conta lembrada; o app
  abre a conta confirmada sem mostrar a cópia anterior.
- Sem resposta do servidor ou sem internet, a cópia local continua
  escondida e a tela de entrada mostra erro genérico com tentativa de
  novo e a informação de que os dados continuam guardados.
- O guia público continua acessível sem expor dados da conta, inclusive
  enquanto a verificação demora.
- Mensagens para a pessoa continuam genéricas, sem detalhe interno.

## Critérios de aceite

- Dado conta lembrada e confirmação segurada, quando o app abre, então
  só aparece a tela de verificação, sem navegação nem dados.
- Dado sessão encerrada, quando a confirmação volta, então aparece a
  entrada com aviso de sessão encerrada e nenhum dado da cópia.
- Dado sessão de outra pessoa, quando a confirmação volta, então abre a
  conta confirmada sem e-mail, vagas ou Administração da anterior.
- Dado servidor sem resposta, quando o app abre, então aparece erro
  genérico com "Tentar de novo" e nenhum dado da cópia.
- Dado guia público com conta lembrada não confirmada, quando abre,
  então o guia aparece sem navegação interna nem dados da conta.

## Comportamento preservado

- Acesso aberto (spec 038), tutorial obrigatório (039/046),
  admin/usuário comum (022/038), PT-BR/EN, três temas, estrela amarela
  de favorito e fila pendente enviada quando a conexão volta.

## Fora de escopo

- Travar sozinha uma aba já aberta quando a sessão é revogada em outro
  aparelho (fecha na próxima sincronização; resíduo registrado).
- Redesign The Janeiro (spec 048, em paralelo) e qualquer mudança de
  servidor, banco ou API.
- Merge e promoção para `main`/PRD: quem promove é o dono.

## Restrições e riscos

- Segurança e privacidade: nenhum dado pessoal antes da confirmação;
  erros genéricos; nada de e-mail lembrado pré-preenchido na entrada.
- Acessibilidade e localização: foco ao entrar, título da aba na
  entrada, textos PT/EN, contraste nos três temas, 320 px.
- Desempenho: toda abertura espera a confirmação; texto progressivo
  após 8 s e saída para o guia enquanto espera.
- Operacional: PR somente para `development`, checks acompanhados.

## Evidência exigida

- Testes de tela dos cinco estados, só com dados sintéticos.
- Capturas de página inteira dos estados, desktop/mobile e
  claro/escuro/alto contraste.
- Validação em quatro lentes: analista de requisitos, PO, UI/UX e
  pen-tester local.
- PR para `development` com checks; sem merge/promoção.

## Decisões abertas

- Nenhuma bloqueante. Trade-off aceito pelo dono: sem internet, os
  dados só aparecem após confirmar a sessão.
