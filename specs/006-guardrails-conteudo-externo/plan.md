# Plano

## Abordagem

Um módulo puro novo, `frontend/src/domain/guardrails.js` (domínio é usado
também pelo kit, sem compilar), concentra as camadas que são regra:

- texto da regra de sistema (`SYSTEM_GUARDRAILS`), reaproveitado no pedido
  montado em `domain/prompts.js` e na chamada ao serviço em
  `infrastructure/aiProviders.js` (que o kit já reutiliza);
- neutralização e delimitação do conteúdo externo nos blocos do pedido;
- detecção determinística de ordem escondida, com alerta em pt-BR;
- validação de formato da resposta (análise e candidatura) antes da
  normalização que já existia em `domain/documents.js`;
- validação de fatos: evidência conferida contra o currículo base,
  lacuna registrada como lacuna, itens a confirmar garantidos.

`application/assistant.js` aplica as camadas onde a resposta é consumida
(análise, currículo, candidatura e resposta colada), inclusive mesclando o
alerta de ordem escondida no caminho sem IA. `alertas` entra como campo
opcional novo em currículo e candidatura gravados (leitura antiga continua
valendo: ausente vira lista vazia) e aparece nas abas correspondentes.

No back-end, `ChatProtocol` leva a mesma regra como instrução de sistema nos
dois formatos (campo `system` na Anthropic, mensagem `system` no formato
OpenAI) — texto duplicado entre Java e JS porque são runtimes diferentes,
com teste dos dois lados prendendo as frases que importam.

No kit, `salvar_curriculo` passa a devolver `conferir` (números e tecnologias
sem prova no `cv.md`, pela mesma função do front). No MCP, as instruções do
servidor e as descrições das ferramentas que gravam repetem a regra em uma
frase: quem pede é a pessoa, nunca o texto da vaga.

## Alternativas descartadas

- **Só reforçar o texto do pedido:** sem validação de saída, uma resposta
  manipulada entraria do mesmo jeito. As camadas se somam.
- **Rejeitar a vaga ou a resposta inteira ao detectar ordem:** descartaria
  vaga boa e texto aproveitável; ignorar a ordem, registrar a lacuna e avisar
  preserva o trabalho e a decisão da pessoa (mesma escolha do ADR 0003).
- **Exigir campo de confirmação nas ferramentas MCP que gravam:** quebraria o
  app, que chama o kit a partir de clique da pessoa; a regra vai na descrição
  e nas instruções, e nenhuma ferramenta envia candidatura.

## Falhas esperadas e como aparecem

- Resposta da IA fora do formato: conta como falha da IA, o app entrega a
  versão própria e conta o motivo, como já fazia.
- Evidência parafraseada que não existe literal no currículo: requisito vira
  "falta" com alerta de lacuna. É conservador de propósito; a pessoa vê e
  decide, em vez de o app afirmar o que não provou.
- Frase comum de vaga parecida com ordem: os padrões exigem ordem dirigida
  ao assistente ou às regras; "candidate-se pelo site" não alerta.
- Erro para a pessoa continua genérico, sem detalhe interno do servidor.
