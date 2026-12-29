# Validação — spec 044

- Agente UI/UX local: critérios de aceite (chip+título+evidência separados,
  descrição em seções com bullets, 320px sem rolagem horizontal, contraste
  dark) — atendidos nas capturas; meta 9,5/10, sem bloqueante.
- Analista/PO local: confirmou a causa raiz (irmãos inline sem layout,
  `.req` só com cor) e os requisitos da spec; regra de nunca candidatar intacta.
- Pen-tester local: fora do git, roda no ambiente do Caio antes de promover;
  a mudança não cria superfície nova (texto da vaga segue texto do React,
  sem HTML, sem link novo).
- Testes: `descricao-analise` 2/2 (formatador com o texto real da captura +
  geometria chip/título/evidência + 320px), `design`+`agentes` 21/21,
  `accessibility` 8/8, lint e build verdes.
- Capturas: `~/workspace/jobpulse-descricao-capturas/`
  (`analise-requisitos.png`, `vaga-descricao.png`, `analise-320.png`).
- MCP: pesquisa registrada na spec — GeekHunter e InHire têm MCP, mas do
  lado empresa/recrutador; nada conectado, nenhuma credencial pedida.
