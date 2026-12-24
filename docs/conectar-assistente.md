# Conectar o seu assistente ao JobPulse (e os caminhos sem chave)

O JobPulse funciona sem chave: quem trabalha é o career-ops, com o seu
currículo. Esta página explica as opções para quem quer mais, sem custo
escondido e sem enviar dados para terceiros sem aprovação.

## Os caminhos, comparados

| Caminho | Custo | Para onde vão currículo e vaga | Qualidade | Limite |
|---|---|---|---|---|
| **career-ops, sem chave (padrão)** | Grátis | Não saem do aparelho/conta | Compara requisito a requisito, reorganiza fatos, registra lacuna | Não escreve texto novo: reorganiza e cita o que já existe |
| **Assistente do navegador** | Grátis | Não saem do aparelho | Texto novo, português mais simples | Só Chrome de computador atualizado, com espaço/memória de sobra; preparo baixa alguns GB, só quando você toca em "Testar a conexão" |
| **Assistente no seu computador (Ollama)** | Grátis (seu computador) | Não saem do computador | Depende do modelo que você instalou | Você instala e mantém; pelo site, precisa liberar só o endereço do site no Ollama (`OLLAMA_ORIGINS` com o endereço exato, nunca `*`) e reiniciar |
| **Assistente já ligado à sua conta** | Quem paga é o dono da instalação, com teto diário | Vão para o serviço configurado no servidor, quando você pede um texto | Texto elaborado | Só existe se o dono ligou; a assinatura do Claude/ChatGPT não cobre esse caminho |
| **Sua chave (avançado)** | Cobrado pelo serviço escolhido, à parte da assinatura | Vão para esse serviço, quando você pede um texto | Texto elaborado | Prefira chave com limite de gasto; sem saldo, o career-ops faz e avisa |
| **Seu agente conectado ao JobPulse (MCP, abaixo)** | O do seu agente, se houver | O agente lê o que o escopo permitir, no seu computador | A do seu agente, com as travas do JobPulse | Agente precisa rodar no seu computador (veja o limite no fim) |

Em todos: nenhum fato é inventado (número/tecnologia sem prova entra para
você conferir), ordem escondida em vaga/e-mail é ignorada e alertada, e
**quem envia a candidatura é sempre você**.

## Integração reversa: o agente se conecta ao JobPulse

Agentes como Muse, ChatGPT e Claude não oferecem uma chave para o
JobPulse chamar usando a sua assinatura. O caminho inverso é o agente se
conectar ao JobPulse pelo protocolo MCP (o padrão que os agentes usam
para conversar com programas). O JobPulse já traz esse servidor:
`mcp/server.mjs`, rodando no seu computador, junto do kit do career-ops.

### Como conectar (somente leitura, o padrão)

Na configuração de MCP do seu agente, adicione o servidor apontando para
a pasta onde você instalou o kit (o exemplo usa `Projects/radar-vagas`):

```json
{
  "mcpServers": {
    "jobpulse": {
      "command": "node",
      "args": ["Projects/radar-vagas/mcp/server.mjs"],
      "env": { "JOBPULSE_MCP_ESCOPO": "leitura" }
    }
  }
}
```

Ajuste o caminho para a sua pasta. Com isso, o agente pode: ver o estado
(`status`), buscar e listar vagas e pontuar (`pontuar_vaga`). Ele **não**
pode ler o seu currículo — nem inteiro, nem em trechos: analisar requisito
a requisito (`analisar_vaga`), montar o currículo sem gravar
(`montar_curriculo`) e preparar a candidatura sem enviar
(`preparar_candidatura`) devolvem conteúdo do currículo, então pedem a sua
aprovação na hora ou o escopo `curriculo`. Gravar e chamar outra IA também
pedem aprovação.

### Aprovação para o resto

Ler o currículo (inteiro ou em trechos, nas ferramentas acima), gravar
(adicionar vagas, salvar currículo,
varrer portais, importar alerta) e chamar a IA do kit (o texto sai do
computador e pode custar) pedem a sua aprovação na hora, na tela do
agente, dizendo o que vai acontecer. Se você recusar — ou se o agente não
souber perguntar — nada acontece.

Se preferir liberar de uma vez, na configuração que você monta, troque o
escopo: `leitura,curriculo`, `leitura,escrita`, `leitura,ia` ou a
combinação que fizer sentido. Liberar é decisão sua, na sua configuração;
nenhum texto de vaga consegue mudar isso.

### Segurança, em linguagem simples

- O servidor conversa só com o programa que você configurou, no seu
  computador. Nunca exponha ele na rede nem por túnel.
- A autenticação aqui é a do seu computador: só quem já tem acesso à sua
  conta e à configuração do agente consegue conectar. Por isso a
  configuração fica no seu aparelho, fora do repositório.
- Toda gravação, leitura do currículo e chamada de IA fica registrada no
  terminal do servidor (ferramenta, aprovação e resultado, sem conteúdo).
- Erro devolvido ao agente não traz caminho interno nem segredo.

### Limite honesto: agente só na nuvem

Agente que roda fora do seu computador (como o Muse) ainda não alcança
este servidor local. Para isso, o JobPulse publicado precisaria de um
MCP remoto com autenticação forte própria: token pessoal criado em
Ajustes, com escopo (leitura por padrão), expiração, revogação, tela de
consentimento, limite de uso e registro — e escrita limitada a rascunho,
nunca envio. Isso está desenhado e no backlog, mas **não** está no ar:
expor currículo e vagas na internet sem esse conjunto pronto e testado
seria risco, não recurso. Quando existir, a conexão será pelo caminho de
conector personalizado do agente (chave ou OAuth), nunca colando senha
nem cookie de sessão.

---

## English summary

JobPulse works without a key: career-ops does the work with your resume.
Optional paths, with no hidden cost: the browser's built-in assistant
(Chrome desktop, on-device, download only when you explicitly test it), a
local model such as Ollama (from the hosted site, allow only the site's
exact origin in `OLLAMA_ORIGINS`, never `*`), an account assistant paid by
the installation owner with a daily cap, or your own API key billed by
that provider (a chat subscription does not cover it).

Reverse integration: agents have no key for JobPulse to call with your
subscription, so the agent connects to JobPulse over MCP instead. Run
`mcp/server.mjs` locally and register it in your agent's MCP settings with
`JOBPULSE_MCP_ESCOPO=leitura` (read-only, the default): status, search,
list and score. Analyzing, drafting a resume and preparing an application
return resume content, so they need approval or the `curriculo` scope —
nothing is written and nothing is ever submitted. Reading the resume,
writing, and calling the kit's AI require your approval at call time
(MCP elicitation) or a scope you explicitly grant in your own config
(`curriculo`, `escrita`, `ia`). Never expose this server on a network.
Cloud-only agents cannot reach a local server yet: a remote MCP needs
strong auth of its own (scoped, expiring, revocable personal token or
OAuth, consent screen, rate limits, audit) and is designed/backlogged,
not shipped.
