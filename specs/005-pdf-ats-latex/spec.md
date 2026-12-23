# PDF de currículo aprovado por ATS, com caminho LaTeX

## Problema

O PDF já era texto de verdade (coluna única, Helvetica padrão), mas faltava o que
sistemas de triagem (ATS) usam para ler sem erro: mapa de caracteres (ToUnicode),
metadados completos, links clicáveis com a URL visível e limpeza de marcações que
quebram a leitura (link em Markdown impresso literal, tabela com barras, imagem,
HTML). Também não havia caminho LaTeX: quem quer o currículo montado em LaTeX
(fontes embutidas pelo motor) não tinha como pedir.

## Requisitos

1. Todo PDF gerado (app no navegador/Vercel e kit local) é legível por ATS:
   texto selecionável e extraível na ordem de leitura, coluna única, sem tabela
   nem coluna lateral, sem imagem de texto, seções com títulos padrão, contato
   em texto puro no corpo e metadados (título, autor, assunto, palavras-chave,
   XMP). Link de Markdown vira texto + URL visível e anotação clicável; e-mail e
   URL soltos também ganham anotação. Tabela vira linhas de texto; imagem vira o
   texto alternativo; HTML é removido, mantendo as palavras.
2. Uma conferência ATS automática (sem IA) roda sobre o Markdown antes de
   entregar: nome, contato (e-mail/telefone/link), seções padrão reconhecidas,
   experiência presente, ausência de tabela/imagem/HTML e texto mínimo. O
   resultado acompanha a entrega (kit e app); problema de conteúdo é aviso claro
   em pt-BR, nunca fato inventado para "passar".
3. LaTeX respeitando o career-ops como fonte: o conteúdo sai do mesmo Markdown
   conferido contra o `cv.md` (trava de fatos, nunca desligada). O kit gera o
   `.tex` (coluna única, sem `tabular`, `\pdfgentounicode`, metadados via
   hyperref) e compila onde houver motor: primeiro o `generate-latex.mjs` do
   career-ops (`--compile-only`, que roda a trava de fatos dele), depois
   `tectonic`/`pdflatex` no PATH. Sem motor, entrega o `.tex` + o PDF padrão e
   avisa — nunca entrega nada nem finge que compilou.
4. Nada da camada de sistema do career-ops é editado; todo acesso entra por
   `kit/career-ops.mjs`. Script que não existe na versão instalada é detectado
   e o caminho degrada com aviso, sem erro interno vazado.
5. Na Vercel/navegador não há motor LaTeX: o app baixa o PDF padrão (requisito 1)
   e oferece baixar o `.tex` para compilar no kit ou onde a pessoa quiser.
6. Repositório público: nenhum currículo, contato ou dado real em código, teste
   ou exemplo — só fixtures fictícias genéricas. Erros em pt-BR simples, sem
   detalhe interno. Nenhum caminho envia candidatura.

## Fora do escopo / limitações registradas

- Fonte embutida no PDF do navegador: a Helvetica é uma das 14 fontes padrão do
  PDF (todo leitor tem, ATS lê bem), mas não vai embutida. Embutir exigiria
  carregar e recortar uma fonte no navegador (peso e dependência, contra a
  constituição nº 7). Quem precisa de fonte embutida usa o caminho LaTeX, onde
  o motor embute.
- PDF com tags de estrutura (PDF/UA): a ordem de leitura já é a ordem do fluxo
  de conteúdo; tags ficam para uma frente futura se algum ATS exigir.
- O `verify-ats.mjs` do career-ops pontua o HTML do pipeline `pdf` dele, não o
  nosso Markdown→PDF; por isso a conferência do requisito 2 é nossa, cobrindo os
  mesmos critérios, e a trava de fatos dele continua sendo a dele.
- O payload do `build-cv-latex.mjs` dele não tem lugar para resumo nem
  certificações (seções somem no `.tex` dele); por isso o `.tex` é gerado aqui a
  partir do Markdown inteiro e a compilação aproveita o motor dele.
