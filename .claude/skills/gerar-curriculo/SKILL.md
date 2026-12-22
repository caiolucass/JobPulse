---
name: gerar-curriculo
description: Gera um currículo adaptado a uma vaga a partir do cv.md, sem inventar fatos, e confere antes de entregar. Use quando a pessoa pedir currículo, CV ou PDF para uma vaga específica.
---

# Gerar currículo

1. **Exigir a análise.** Se a vaga não tem relatório em `reports/`, rode `analisar-vaga` antes. Nota abaixo de 4,0: diga isso e confirme que a pessoa quer seguir.
2. **Mapear.** Para cada requisito obrigatório, ache o trecho do `cv.md` que o sustenta. Sem trecho, não entra no currículo: pergunte à pessoa e, se ela confirmar, atualize o `cv.md` primeiro.
3. **Escrever.** Em `CAREER_OPS_HOME`, siga `modes/pdf.md`. Idioma igual ao da vaga. Use os termos da vaga só onde o fato já existe com outro nome. Cargos, datas, empresas e números ficam idênticos ao `cv.md`; experiência em ordem do mais recente ao mais antigo.
4. **Conferir.** Rode `node verify-cv-facts.mjs <arquivo>` e `node verify-ats.mjs <arquivo>`. Reprovou, corrija o texto; nunca use `--skip-fact-check`.
5. **Entregar** o caminho do PDF, o que mudou em relação ao `cv.md` e as lacunas que ficaram de fora. A próxima `rodada` avisa a pessoa; `salvar_curriculo` avisa na hora quando o resultado for Markdown.

Pronto quando a conferência de fatos passar e todo número do currículo existir no `cv.md`.
