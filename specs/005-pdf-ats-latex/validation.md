# Validação

- `npm test` (kit): 63 testes, 62 passam, 1 pulado (integração com career-ops
  real, sem `CAREER_OPS_HOME` instalado neste ambiente). Novos P5–P10 em
  `test/pdf.test.mjs`: extração do PDF gerado na ordem de leitura com acentos
  e URL visível, tabela/imagem/HTML virando texto, conferência ATS aprovando
  e apontando lacuna, `.tex` sem tabela/coluna com escape e metadados, kit
  em LaTeX sem motor (entrega `.tex` + PDF padrão com aviso) e com o motor do
  career-ops (compila por ele, sem `--skip-fact-check`).
- Conferência externa do PDF gerado (poppler): `pdfinfo` mostra título,
  autor, assunto, palavras-chave, criador/produtor e Metadata Stream;
  `pdffonts` mostra as duas fontes com `uni: yes` (ToUnicode presente);
  `pdftotext -raw` devolve o texto completo na ordem, com acentos e a URL do
  link visível. Fonte segue não embutida no PDF do navegador (limitação
  registrada na spec; o caminho LaTeX embute).
- Front: `npm run lint`, `npm run format:check` e `npm run build` verdes.
  Testes de tela (Playwright) não rodados neste ambiente; a mudança de tela é
  um botão a mais e a mensagem de download, cobertas pelo build/lint.
- Compilação LaTeX real não executada aqui: não há tectonic nem pdflatex
  neste ambiente (`which` vazio) e a Vercel não tem motor LaTeX. O caminho de
  compilação é exercitado por teste com motor falso do career-ops e degrada
  com aviso sem motor; a primeira compilação real acontece no computador da
  pessoa (kit), onde o diagnóstico (`status`) informa o motor disponível.
- Backend não foi tocado.
