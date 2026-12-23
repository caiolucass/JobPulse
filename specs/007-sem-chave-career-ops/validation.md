# Validação

- Kit (`npm test`): 81 testes, 80 passam, 1 pulado (integração com
  career-ops real, sem `CAREER_OPS_HOME` neste ambiente). Cobre: nota do
  prescore e ordem escondida na vaga, saúde pelo `doctor`, entrega dos
  bytes do PDF pelo kit, ausência da seção de destaques no PDF (texto
  extraído) e no LaTeX, ausência no `tailorResume`.
- Front: lint e build verdes; Playwright direcionado verde (sem chave pelo
  career-ops sem copiar/colar, PDF LaTeX do servidor, degradação honesta,
  dois caminhos com limite do site, escolha antiga cai no career-ops).
- Compilação real provada localmente em 2026-12-23: o `.tex` gerado de um
  currículo fictício (com seção de destaques antiga no Markdown) compilou
  com `pdflatex` isolado (`openin_any=p`, `openout_any=p`, sem shell), fonte
  embutida (`pdffonts`: emb yes), metadados de título/autor, acentos e ordem
  de leitura corretos no `pdftotext`, e sem a seção de destaques.
- Backend: `LatexResumeCompilerTest` cobre a mesma compilação quando há
  `pdflatex`, e recusa documento estranho, `\input` e `\write18`. Sem
  Java/Maven neste ambiente, ele roda no CI, onde a imagem do backend
  instala o TeX Live.
- Limite honesto: no site o app não alcança os arquivos do computador;
  varrer, sincronizar e salvar no career-ops só rodam localmente.
