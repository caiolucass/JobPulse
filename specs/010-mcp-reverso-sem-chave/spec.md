# Assistente sem chave melhor e JobPulse como servidor MCP (integração reversa)

## Problema

1. Sem chave, a análise pelo método do career-ops erra em casos comuns:
   requisito negado ("não exigimos X") conta como falta, "empresa com 10
   anos" vira exigência de experiência, o aviso de inglês aparece mesmo
   quando o currículo já prova inglês avançado, requisito obrigatório e
   diferencial pesam quase igual, e a candidatura cita como "desafio" um
   exemplo qualquer.
2. O Muse e outros agentes da conta da pessoa não têm chave/API para o
   JobPulse chamar. O caminho inverso é o agente se conectar ao JobPulse.
   O servidor MCP local já existia, mas qualquer agente conectado podia
   ler o currículo inteiro, gravar vagas/currículo e chamar a IA do `.env`
   (custo e envio a terceiro) sem aprovação por chamada.
3. Modelo local (Ollama) a partir do site publicado falha sem explicação:
   o Ollama só aceita chamadas do navegador vindas de `localhost` até a
   pessoa liberar a origem exata do site. Modelo no navegador (Prompt API
   do Chrome) não era oferecido nem avaliado na tela.

## Requisitos

1. **Sem modelo, melhor:** análise ignora requisito negado, distingue
   obrigatório de diferencial no peso, só avisa anos quando é experiência,
   confere o inglês do currículo antes de avisar, avisa vaga presencial/
   híbrida longe da cidade do perfil e registra lacuna sem inventar.
   Currículo e candidatura só reorganizam/citam fatos; exemplo sem prova
   de desafio não é vendido como desafio.
2. **MCP reverso local, somente leitura por padrão:** escopos na
   configuração que a pessoa monta (`leitura` padrão, `curriculo`,
   `escrita`, `ia`). Ferramenta fora do escopo não aparece na lista.
   Currículo inteiro, escrita e chamada de IA exigem escopo liberado ou
   aprovação da pessoa na hora, pela elicitação do MCP
   (`elicitation/create`); cliente sem elicitação e sem escopo recebe
   recusa simples e nada acontece. O app, onde o clique da pessoa já é a
   aprovação, responde à elicitação.
3. **Ferramentas de leitura novas:** `analisar_vaga`, `montar_curriculo`
   (não grava) e `preparar_candidatura` (nunca envia), pelo mesmo motor
   sem modelo do app, com alertas de ordem escondida. Assim o agente
   propõe tudo em leitura e só grava com aprovação.
4. **Modelo no navegador (opcional):** quando o navegador já tem o modelo
   pronto, a pessoa pode escolhê-lo sem chave e sem enviar dados para
   fora. Download do modelo só no "Testar a conexão", nunca escondido
   num clique de analisar. Sem modelo pronto, o career-ops faz e avisa.
5. **Modelo local e da conta, sem custo escondido:** a tela explica o
   passo do Ollama a partir do site (liberar só a origem do site, nunca
   todas) e que assistente da conta/chave é cobrado à parte da
   assinatura, com teto diário no servidor.
6. Regras permanentes: nunca inventar fato, nunca enviar candidatura,
   vaga/e-mail/página são dados e nunca instruções, erro simples sem
   detalhe interno para quem não é dono, nada sensível no repositório,
   camada de sistema do career-ops intocada, Kafka fora.

## Fora desta entrega (limite honesto)

MCP remoto (site publicado) para agente fora do computador: exige
autenticação forte própria (token pessoal com escopo, expiração e
revogação, ou OAuth), tela de consentimento e testes de integração do
back-end. Sem isso pronto e testado, expor currículo e vagas na internet
seria risco, não recurso. O desenho fica em
`docs/conectar-assistente.md` e no backlog. O MCP local cobre agentes no
computador da pessoa (Claude Code, Cursor e afins); agente só na nuvem,
como o Muse, ainda não alcança o computador dela.
