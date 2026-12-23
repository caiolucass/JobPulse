# 0002 — Currículo em PDF legível por ATS e caminho LaTeX pelo kit

- **Estado:** Aceito — [PR #27](https://github.com/caiolucass/JobPulse/pull/27) aprovado e publicado na `main` (22/12/2026)
- **Relacionado:** `specs/005-pdf-ats-latex/`, skill `write-resume`

## Contexto

Muitas empresas usam um sistema que lê o currículo automaticamente antes de uma pessoa ver (o chamado ATS). Se o PDF tiver texto que a máquina não consegue ler direito — acento quebrado, link virando texto solto, tabela que embaralha a leitura —, o currículo pode ser descartado sem ninguém ler.

O PDF anterior já era de coluna única e com texto de verdade, mas faltavam cuidados de leitura por máquina, e não havia caminho em LaTeX (um jeito de montar documento muito usado para currículo bem formatado) nem conferência automática de legibilidade.

## Decisão

- O PDF padrão, gerado no app e no kit, passa a cuidar da leitura por máquina: acentos e símbolos legíveis ao copiar e buscar, informações do documento completas, links clicáveis sem sair do texto, tabela virando linhas de texto e imagem virando texto alternativo.
- Uma conferência automática, sem IA, avisa sobre problemas de legibilidade (nome, contato, seções esperadas, experiência, tabela/imagem). Lacuna é aviso para a pessoa decidir — nunca vira fato inventado no currículo.
- O caminho LaTeX nasce do mesmo texto já conferido contra o `cv.md`, respeitando o career-ops como fonte: o arquivo `.tex` é gerado aqui e a compilação aproveita o motor de lá, sem editar a camada de sistema dele e sem pular a conferência de fatos. No navegador, onde não há motor LaTeX, o app entrega o `.tex` para baixar; sem motor no computador, o kit entrega o PDF padrão junto do `.tex`, com aviso em linguagem simples.

## Alternativas consideradas

- **Só melhorar o visual do PDF:** não resolve a leitura por máquina, que é onde o currículo é barrado.
- **Usar o gerador LaTeX do career-ops como está:** o pacote dele não carrega resumo nem certificações, e essas seções sumiriam do currículo. Por isso o `.tex` nasce do texto conferido aqui.

## Consequências

- O currículo fica mais fácil de ler por máquina e por pessoa, sem mudar nenhum fato.
- Limitações registradas na spec: a fonte do PDF do navegador não vai embutida (é fonte padrão de todo leitor; quem precisa de fonte embutida usa o LaTeX) e não há marcação de estrutura de acessibilidade do PDF, porque a ordem de leitura já é a ordem do texto.
- Publicado no PR #27: o PDF padrão do app e do kit já sai com os cuidados de leitura por máquina, a conferência automática avisa no download e o botão **Baixar LaTeX** entrega o `.tex`.

## Atualização (23/12/2026, em revisão)

O PDF entregue passa a ser o compilado do LaTeX em todos os caminhos, inclusive no app online: o `pdflatex` roda dentro do container do próprio backend, com pacotes fixos na imagem, compilação isolada e nenhum serviço externo recebendo o currículo. No computador, o kit compila pelo motor do career-ops e devolve os bytes ao app. Motor no navegador foi descartado pelo tamanho (dezenas de MB de motor mais 90–400 MB de dados) e tectonic no servidor por baixar pacotes em tempo de uso. Falha de compilação degrada para o PDF padrão com aviso em linguagem simples.
