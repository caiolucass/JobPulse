# 035 — Validação (autoavaliação honesta)

Evidência: capturas em `~/workspace/jobpulse-front-zero-capturas4/`
(login, vagas desktop/mobile/dark/320/texto-grande, guia, admin,
instalar, tutorial — desktop e mobile onde aplicável).

- B1 ✓ wordmark sozinho e legível na barra (1,5rem), pulso contido no
  P; em 320 px e texto grande, só o selo maior. Frase só na sidebar.
- B2 ✓ filtros mostram só etapas com vagas (Todas/Novas/Enviadas na
  captura); contador 0 nunca aparece; selecionada zerada fica sem número.
- B3 ✓ cookie é barra fina (~64 px desktop) com texto curto + Entendi,
  acima da nav inferior; toast sobe acima dela; respiro no rodapé.
- B4 ✓ texto grande (gg): atalhos descem de linha com rótulo inteiro
  (Sair visível), nav inferior sem truncar, cookie não vira tela cheia.
- B5 ✓ guia com vagas fictícias realistas marcadas como exemplo
  (cargo/empresa/nota/etapa, requisitos, PDF); sem rótulos `// …`.
- B6 ✓ admin com pedido em card (aprovar/recusar 44 px; remover e
  recusar já pediam confirmação), instalar com benefício + passos
  numerados, tutorial com progresso numerado (✓/atual/próximos).
- P0 ✓ "E-mail e senha", warning em "Alterações não salvas", copy do
  currículo simples, seção "Sem chave, já funciona", estrela
  guardar/tirar nos favoritos, legenda do cartão curta, tabular-nums,
  scroll-padding, inputs ≥16 px no mobile. EN acompanhou.

Segurança (pen-tester local, leitura): nenhum HTML injetado novo, nenhum
segredo, nomes do guia são fictícios e marcados, admin continua só do
administrador com conferência no servidor, erros seguem genéricos.

Nota honesta pós-passada: 8,6 (era 7,8). Não é 10. O que ainda separa:
funil/etapas sem redesenho (decisão desta passada), login estrutural
intocado, atalhos mobile em duas linhas ocupam o topo, cookie ainda
sobrepõe conteúdo até ser dispensado (barra, não card), e a ilustração
do guia continua sendo ilustração — não a tela real.
