# Decisões do projeto (ADRs)

Aqui ficam registradas as decisões importantes do JobPulse: o que foi decidido, por quê, o que foi deixado de lado e o que muda na prática. Cada registro é um ADR (do inglês *Architecture Decision Record*, "registro de decisão de arquitetura").

A ideia é simples: daqui a meses, qualquer pessoa — ou assistente — consegue entender por que o projeto é do jeito que é, sem precisar adivinhar.

## Como ler o estado de cada decisão

- **Proposto:** a decisão foi escrita e está em revisão, mas ainda não vale. Pode ser um PR aberto ou uma frente em preparação. Nada aqui deve ser descrito como pronto.
- **Aceito:** a decisão foi aprovada, entrou na `main` e vale para o projeto.
- **Substituído:** uma decisão mais nova tomou o lugar desta. O registro antigo fica, apontando para o novo.

Quando um PR de uma decisão proposta for aprovado e publicado, quem publicar atualiza o estado aqui para **Aceito**, na mesma mudança ou logo em seguida. Se a decisão mudar no caminho, o registro é corrigido para contar a verdade, não o plano inicial.

## Lista

| Nº | Decisão | Estado |
|---|---|---|
| [0001](0001-central-de-notificacoes.md) | Central de notificações dentro do app | Aceito — [PR #34](https://github.com/caiolucass/JobPulse/pull/34) publicado |
| [0002](0002-pdf-ats-e-latex.md) | Currículo em PDF legível por ATS e caminho LaTeX pelo kit | Aceito — [PR #27](https://github.com/caiolucass/JobPulse/pull/27) publicado |
| [0003](0003-conteudo-externo-e-dado-nao-instrucao.md) | Vaga, e-mail e página são dados, nunca instruções | Proposto — reforço em preparação, ainda sem PR; a regra base já vale na `main` |
| [0004](0004-conectar-assistente-sem-complicacao.md) | Conectar um assistente sem complicação, em linguagem simples | Proposto — em preparação, ainda sem PR |
| [0005](0005-reforcos-de-seguranca.md) | Reforços de segurança: limites, tokens e confiança no proxy | Aceito — [PR #30](https://github.com/caiolucass/JobPulse/pull/30) publicado |
| [0006](0006-system-design-documentado.md) | System design documentado no repositório | Aceito — [PR #28](https://github.com/caiolucass/JobPulse/pull/28) publicado |
| [0008](0008-mcp-reverso-somente-leitura.md) | JobPulse como servidor MCP, somente leitura por padrão | Proposto — em revisão |
| [0007](0007-env-e-gitignore.md) | `.env.example` completo e `.gitignore` que protege arquivos locais | Aceito — [PR #29](https://github.com/caiolucass/JobPulse/pull/29) e [PR #32](https://github.com/caiolucass/JobPulse/pull/32) publicados |

## Como registrar uma decisão nova

1. Copie o formato de um ADR existente: contexto, decisão, alternativas consideradas, consequências e estado.
2. Use o próximo número da lista, com nome curto em português: `NNNN-nome-da-decisao.md`.
3. Escreva em linguagem simples. Se um termo técnico for inevitável, explique em uma frase.
4. Não invente fato: se algo ainda não foi aprovado ou publicado, o estado é **Proposto**.
5. Este repositório é público: nenhum segredo, dado pessoal ou detalhe interno sensível entra em um ADR.
