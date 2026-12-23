# 0007 — `.env.example` completo e `.gitignore` que protege arquivos locais

- **Estado:** Aceito — [PR #29](https://github.com/caiolucass/JobPulse/pull/29) e [PR #32](https://github.com/caiolucass/JobPulse/pull/32) aprovados e publicados na `main` (22/12/2026)
- **Relacionado:** [README](../../README.md), [SECURITY.md](../../SECURITY.md)

## Contexto

Este repositório é público. Currículo, contato, chave e arquivo de configuração com segredo nunca podem entrar no Git — nem por engano, nem em teste ou exemplo.

Antes desta decisão, o `.env.example` da raiz documentava só as variáveis do kit, e o `.gitignore` cobria o básico (`.env`, `dados/` e pouco mais). Quem rodava o projeto precisava caçar o resto das variáveis no código e na tabela do README, e um arquivo pessoal com nome comum podia ir para o Git sem aviso.

## Decisão

- O `.env.example` passa a documentar todas as variáveis do projeto — kit, servidor e publicação — com comentário em linguagem simples do que cada uma é e onde obter, sem nenhum valor real. Fica explícito que o `.env` da raiz é só do kit e que a tela não usa variável nenhuma.
- O `.gitignore` passa a cobrir também os nomes comuns de arquivo pessoal e de segredo: currículo e PDF pessoal, chaves e certificados, pastas de saída, pastas locais de ferramentas e artefatos de sistema e editor. O `.dockerignore` segue a mesma ideia, para segredo nem entrar no contexto da imagem.
- Um teste automático confere as duas coisas: que caminho de segredo e dado pessoal fica fora do Git, que os arquivos de exemplo ficam dentro, e que toda variável usada no código está documentada em algum exemplo, com segredo sempre vazio no exemplo.
- O PR #32 fechou os contextos que ainda faltavam: o back-end ganhou o próprio `.dockerignore` (o da raiz não vale no contexto dele), o `.vercelignore` impede que um deploy pela CLI suba `.env`, chaves ou dado pessoal, o Nginx próprio responde 404 para arquivo oculto ou de ambiente, o instalador cria o `.env` legível só pela pessoa (0600 onde o sistema respeita) e os exemplos voltaram a documentar todas as variáveis, só com nomes e placeholders.

## Alternativas consideradas

- **Documentar as variáveis só no README:** a tabela do README ajuda quem publica, mas não é o arquivo que a pessoa copia para configurar. Exemplo completo e comentado evita erro na origem.
- **Confiar na atenção de quem commita:** engano acontece justamente quando a pessoa está com pressa. A proteção precisa ser automática e testada.

## Consequências

- Configurar o projeto vira copiar o exemplo e preencher, sem caçar variável no código.
- Arquivo pessoal com nome comum para de correr risco de ir ao GitHub por engano.
- A auditoria registrada no PR não encontrou segredo nem dado pessoal já publicado na `main`; se um dia encontrar, remover do histórico é uma decisão separada, com o dono.
- Publicado nos PRs #29 e #32: a conferência do histórico e dos diffs não encontrou `.env` real, chave, certificado nem dado pessoal já publicado — só os arquivos `.env.example`.
