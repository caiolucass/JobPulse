# Plano

## Como era

- `frontend/src/domain/pdf/resumePdf.js`: Markdown → PDF artesanal (compartilhado
  por app e kit), Helvetica Type1 sem embutir, WinAnsi sem ToUnicode, metadados
  só título/autor/produtor, link de Markdown impresso literal, tabela com barras.
- `kit/career-ops.mjs` `saveResume`: grava `.md` + `.pdf` em `output/radar/` e
  roda `verify-cv-facts.mjs`. Nenhum caminho LaTeX, nenhuma conferência ATS.
- App (`downloadResume`): baixa o mesmo PDF; sem aviso de leitura por ATS.

## Desenho

- Domínio puro, compartilhado por app e kit (sem dependência nova):
  - `pdfDocument.js`: ToUnicode (CMap) nas duas fontes, XMP + Info completo
    (assunto/palavras-chave/criador), anotações de link por página.
  - `winAnsi.js`: tabela inversa código → Unicode para o CMap.
  - `resumePdf.js`: limpeza do Markdown (link, imagem, tabela, HTML, citação,
    cerca de código) preservando as palavras; anotações para URL/e-mail da linha.
  - `atsCheck.js` (novo): conferência estrutural sobre o Markdown usando
    `readResume` (seções/contato já reconhecidos). Devolve problemas e avisos
    em pt-BR.
  - `resumeLatex.js` (novo): Markdown → `.tex` completo e mínimo (só
    `fontenc`/`lmodern`/`hyperref`), coluna única, escape de especiais, negrito
    e links preservados, URL visível, metadados no hyperref.
- Kit (`kit/career-ops.mjs`, única porta): `saveResume` aceita
  `formato: 'pdf' | 'latex'`; no LaTeX grava `.tex` e compila nesta ordem —
  `generate-latex.mjs --compile-only` do career-ops se existir (trava de fatos
  dele roda dentro), senão `tectonic`, senão `pdflatex` (2 passadas, sem shell,
  tempo limite), senão PDF padrão com aviso. Limpa auxiliares de compilação.
  Retorno ganha `ats`, `formatoUsado`, `latex` e `aviso` quando houver.
  `diagnostico` informa o motor LaTeX disponível.
- MCP: `salvar_curriculo` ganha `formato` opcional (`pdf`/`latex`).
- App: mensagem de download inclui o aviso ATS quando houver problema; botão
  "Baixar LaTeX" baixa o `.tex` (compilação é no kit/computador da pessoa).

## Testes

- `test/pdf.test.mjs`: extrator mínimo no teste (lê fluxo de conteúdo +
  ToUnicode, como um ATS) provando ordem e texto; metadados/XMP; anotações;
  limpeza de link/tabela/imagem/HTML; conferência ATS aprovando e reprovando;
  `.tex` sem tabela/coluna, com escape e metadados; kit salvando em LaTeX sem
  motor (degrada com aviso) e com motor falso no PATH (compila e limpa).
- Suítes afetadas: `npm test` (kit), lint/build do front.
