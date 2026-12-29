# Validação 037

- UI/UX escreveu a spec estrutural; analista/pen-tester listou o que
  não pode quebrar. Implementado local, sem PR/merge/push.
- Reavaliação UI/UX nas primeiras capturas: 7,9 (festa solta no
  canto, escuro em transição, toast sobre abas, funil ambíguo).
  Correções na mesma passada: festa centrada em pílula, funil com
  filete proporcional ao total e Favoritas sempre visível, stepper
  mobile só com rótulo da etapa atual, abas do detalhe sem colar,
  cookie com copy completa + EN, arquivada sem opacity, atalhos de
  volta no tablet (48–64rem), recaptura assentada (reduced motion,
  escuro desde o início). Nota honesta pós-correção: ~8,8 — não 10.
- Analista/PO/pen-tester: bloqueantes tratados (copy do cookie,
  aria-pressed do Arquivar, confirmação chaveada por vaga, barra do
  funil proporcional ao total). Ressalvas que ficam: Sair no celular
  via Ajustes expõe conta antes do botão; cookie no fim do cartão
  fica abaixo da dobra; toast ainda flutua sobre conteúdo ao
  arquivar; 320 px degrada em busca/ordenar.
- Testes: lint/Prettier/build verdes; design+entrada+agentes+
  acessibilidade 30/30; rodada maior com app+fluxos 86/86 (antes das
  correções finais de CSS, revalidada nos 30).
- Capturas: ~/workspace/jobpulse-front-zero-capturas6/
