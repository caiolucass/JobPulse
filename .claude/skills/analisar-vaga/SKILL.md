---
name: analisar-vaga
description: Analisa vagas contra o currículo e dá nota de 0 a 5 com evidência. Use quando a pessoa colar um link ou descrição de vaga, pedir para ver vagas novas ou perguntar se vale a pena se candidatar.
---

# Analisar vaga

1. **Juntar as vagas.** Com link ou texto, use o que veio. Sem nada, chame `varrer_portais` (portais configurados) ou `buscar_gupy` (um termo). Se houver conectores de vagas ligados na conta, como Indeed ou Dice, busque neles também e grave os achados com `adicionar_vagas`. Alerta do LinkedIn colado vai para `importar_linkedin`.
2. **Filtrar.** Descarte repetidas e as que têm nota do prescore abaixo de 3. Com mais de 5 restantes, mostre a lista e pergunte quais analisar.
3. **Avaliar.** Em `CAREER_OPS_HOME`, leia `AGENTS.md` e siga `modes/oferta.md` (ou `modes/pt/oferta.md` se `language.modes_dir` apontar para ele). Ele grava o relatório em `reports/` e a linha no tracker.
4. **Responder** com, por vaga:
   - nota e decisão: 4,0 ou mais, candidatar; 3,0 a 3,9, só com motivo específico; abaixo de 3,0, pular
   - requisitos obrigatórios: atende, parcial ou falta, cada um com o trecho do `cv.md` que prova
   - o que perguntar ao recrutador e qualquer alerta da vaga

Pronto quando todo requisito obrigatório da vaga tiver um veredito e uma evidência, ou a palavra "falta".
