# Plano

- `AiPanel`: dois caminhos (career-ops sem chave, padrão; chave, avançado).
  `savedPath` mapeia escolhas antigas (`solo`, `own`) para `careerops`.
  Textos pelo efeito, sem jargão, com o limite do site dito na tela.
- Some `OwnAi.jsx` (copiar/colar) e as funções `copyResumeRequest` /
  `acceptResumeAnswer`; a vaga não oferece mais esse caminho.
- `assistant.js`: sem assistente conectado, quem escreve é o método do
  career-ops já embutido (`domain/offline`), igual para os três botões.
  Com o kit direto no computador, a análise consulta a nova ferramenta
  `pontuar_vaga` (prescore do career-ops) e o currículo gerado é salvo e
  conferido pelo kit; falha vira aviso simples, nunca bloqueio.
- `mcp/server.mjs`: ferramenta `pontuar_vaga` sobre `scoreJobs`
  (prescore), somente leitura, com a regra permanente na descrição.
- `CareerOpsPanel` aparece também no site: explica o que só roda no
  computador; botões de sincronizar/varrer só onde o kit responde.
- `AiRequirements` e mensagens de queda falam career-ops, não "só o
  JobPulse" nem copiar/colar.
- README, ADR 0004 e system design atualizados com o limite honesto.
- PDF LaTeX: `pdflatex` na imagem do backend (`texlive-latex-base`,
  `texlive-latex-recommended`, `lmodern`), endpoint autenticado
  `POST /api/resume/pdf` compilando só o `.tex` gerado pelo app, isolado
  (`openin_any=p`, `openout_any=p`, shell desligado, tempo/tamanho
  limitados, limite por pessoa). No computador, `salvar_curriculo` com
  `formato: "latex"` e entrega dos bytes ao app. Falha degrada para o PDF
  padrão com aviso honesto.
