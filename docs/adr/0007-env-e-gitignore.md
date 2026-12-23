# 0007 — `.env.example` completo e `.gitignore` que protege arquivos locais

- **Estado:** Proposto — [PR #29](https://github.com/caiolucass/JobPulse/pull/29) aberto, ainda não publicado (22/12/2026)
- **Relacionado:** [README](../../README.md), [SECURITY.md](../../SECURITY.md)

## Contexto

Este repositório é público. Currículo, contato, chave e arquivo de configuração com segredo nunca podem entrar no Git — nem por engano, nem em teste ou exemplo.

Na `main` de hoje, o `.env.example` da raiz documenta só as variáveis do kit, e o `.gitignore` cobre o básico (`.env`, `dados/` e pouco mais). Quem roda o projeto precisa caçar o resto das variáveis no código e na tabela do README, e um arquivo pessoal com nome comum pode ir para o Git sem aviso.

## Decisão proposta

- O `.env.example` passa a documentar todas as variáveis do projeto — kit, servidor e publicação — com comentário em linguagem simples do que cada uma é e onde obter, sem nenhum valor real. Fica explícito que o `.env` da raiz é só do kit e que a tela não usa variável nenhuma.
- O `.gitignore` passa a cobrir também os nomes comuns de arquivo pessoal e de segredo: currículo e PDF pessoal, chaves e certificados, pastas de saída, pastas locais de ferramentas e artefatos de sistema e editor. O `.dockerignore` segue a mesma ideia, para segredo nem entrar no contexto da imagem.
- Um teste automático confere as duas coisas: que caminho de segredo e dado pessoal fica fora do Git, que os arquivos de exemplo ficam dentro, e que toda variável usada no código está documentada em algum exemplo, com segredo sempre vazio no exemplo.

## Alternativas consideradas

- **Documentar as variáveis só no README:** a tabela do README ajuda quem publica, mas não é o arquivo que a pessoa copia para configurar. Exemplo completo e comentado evita erro na origem.
- **Confiar na atenção de quem commita:** engano acontece justamente quando a pessoa está com pressa. A proteção precisa ser automática e testada.

## Consequências

- Configurar o projeto vira copiar o exemplo e preencher, sem caçar variável no código.
- Arquivo pessoal com nome comum para de correr risco de ir ao GitHub por engano.
- A auditoria registrada no PR não encontrou segredo nem dado pessoal já publicado na `main`; se um dia encontrar, remover do histórico é uma decisão separada, com o dono.
- Enquanto o PR não for aprovado e publicado, vale o `.env.example` e o `.gitignore` atuais.
