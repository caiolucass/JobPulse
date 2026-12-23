# 0008 — JobPulse como servidor MCP, somente leitura por padrão

## Estado

Proposto — em revisão neste PR; só vale depois de aprovado e publicado.

## Contexto

O assistente da conta da pessoa (Muse, ChatGPT, Claude) não tem chave/API
que o JobPulse possa chamar usando a assinatura dela. O caminho inverso é
o agente se conectar ao JobPulse por MCP. O servidor local já existia,
mas qualquer agente conectado lia o currículo inteiro, gravava e chamava
a IA do `.env` (envio a terceiro e custo) sem aprovação por chamada.

## Decisão

- Escopos na configuração que a pessoa monta: `leitura` (padrão),
  `curriculo`, `escrita`, `ia`. Fora do escopo, a ferramenta nem aparece
  para cliente sem elicitação.
- Currículo inteiro, escrita e IA exigem escopo ou aprovação da pessoa na
  hora, pela elicitação do MCP, com a ação descrita em linguagem simples
  (para IA: destino e custo). Recusa ou cliente sem elicitação: nada
  acontece. No app, o clique da pessoa é a aprovação.
- Ferramentas de leitura novas (`analisar_vaga`, `montar_curriculo`,
  `preparar_candidatura`) sobre o motor sem modelo, para o agente propor
  tudo antes de qualquer gravação. Preparar nunca envia.
- Validação de tipo/tamanho, fila de escrita, erro sem caminho interno e
  registro de auditoria sem conteúdo.
- Modelo no navegador como opção sem chave, só quando já pronto;
  download apenas no teste explícito. Modelo local com o passo da origem
  exata documentado na tela.

## Alternativas consideradas

- **MCP remoto no site publicado, já:** exigiria autenticação forte
  própria (token pessoal com escopo/expiração/revogação ou OAuth),
  consentimento, limites e testes de integração do back-end. Sem isso,
  expor currículo e vagas seria risco. Fica desenhado em
  `docs/conectar-assistente.md` e no backlog.
- **Token no servidor local:** quem inicia o processo define o ambiente;
  token ali não prova quem chamou. A autenticação local é a conta do
  computador e a configuração do agente.
- **Copiar e colar para outro assistente:** já removido; sem chave, quem
  trabalha é o career-ops.

## Consequências

Agente no computador trabalha com o JobPulse em leitura e só grava com
aprovação. Agente só na nuvem ainda não alcança o servidor local — limite
dito na documentação, sem promessa escondida.
