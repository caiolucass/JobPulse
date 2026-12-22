# Radar de vagas

Reúne vagas, mostra o quanto cada uma combina com o seu currículo, gera um currículo por vaga e prepara a candidatura. O envio é sempre seu.

Funciona de dois jeitos, com o mesmo código:

| | Versão instalável | Dentro do Claude |
|---|---|---|
| Onde roda | Navegador, celular e computador, como aplicativo | Claude, no navegador, celular e desktop |
| Seus dados | Só no aparelho | Na sua conta, iguais em todos os aparelhos |
| Inteligência artificial | Muse, OpenRouter, OpenAI, Ollama ou outra no formato da OpenAI, com a sua chave | Claude, ou outra pelo kit no computador |
| Entrada de vagas | Link, alerta do LinkedIn, arquivo | Também Indeed, Gupy e portais do career-ops |

## Instalar no celular ou no computador

Abra **https://caiolucass.github.io/radar-vagas/** e:

- **Android ou computador (Chrome, Edge):** Ajustes → Instalar, ou o menu do navegador → Instalar app.
- **iPhone ou iPad (Safari):** Compartilhar → Adicionar à Tela de Início.

Abre sem internet; só a IA precisa de conexão. Para levar os dados de um aparelho a outro, use Ajustes → Baixar cópia e importe no outro. A cópia tem o seu currículo.

Para publicar a sua: faça um fork e, em Settings → Pages, escolha **Deploy from a branch**, `main`, `/docs`.

## Usar outra IA

**Na versão instalável:** Ajustes → Inteligência artificial. Escolha o serviço, cole a chave e toque em Testar. Para o Muse, a chave é criada em [dev.meta.ai](https://dev.meta.ai); a Meta não libera a API em todos os países. Se o serviço não aceitar chamadas vindas do navegador, use o OpenRouter ou o kit.

**No app do computador, pelo kit:** abra o `.env` da pasta `radar-vagas` e preencha:

```
RADAR_IA_URL=https://api.meta.ai/v1
RADAR_IA_MODELO=muse-spark-1.3
RADAR_IA_CHAVE=sua-chave
```

Depois, no app: Ajustes → Inteligência artificial → Outra IA, pelo kit.

O kit também é um servidor MCP, então agentes compatíveis podem usar as ferramentas dele direto.

## Kit para o computador

Liga o app ao [career-ops](https://github.com/career-ops-hq/career-ops). Precisa de Node 22.19+ e Git. Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário: é onde o app procura.

- **Windows:** dois cliques em `instalar.cmd`.
- **macOS e Linux:** `node instalar.mjs`.

O instalador baixa o career-ops ao lado, confere se é exatamente a versão 2.0.0 e só então instala as dependências. Não sobrescreve arquivos seus. Se faltar o seu perfil, abra o Claude Code na pasta `career-ops` e diga "quero começar".

Escreva `target_roles` no `profile.yml` em português e em inglês: a nota compara o título da vaga com essa lista.

### Avisos com o app fechado

```bash
node src/radar.mjs testar-aviso
npm run rodada
```

No Windows, para rodar todo dia:

```powershell
$a = New-ScheduledTaskAction -Execute "node.exe" -Argument "src/radar.mjs rodada" -WorkingDirectory "$HOME\Projects\radar-vagas"
Register-ScheduledTask -TaskName "Radar de vagas" -Action $a -Trigger (New-ScheduledTaskTrigger -Daily -At 8:17am)
```

No Linux ou macOS, com `crontab -e`:

```cron
17 8 * * 1-5 cd ~/Projects/radar-vagas && node src/radar.mjs rodada >> radar.log 2>&1
```

Para o celular, instale o ntfy e defina `RADAR_NTFY_TOPICO` no `.env`, com um nome longo e aleatório: quem souber o nome lê os avisos.

### Registrar em um cliente MCP

```json
{ "mcpServers": { "radar-vagas": { "command": "node", "args": ["/caminho/para/radar-vagas/mcp/server.mjs"] } } }
```

## Desenvolver

```bash
npm test                                   # sem rede
CAREER_OPS_HOME=../career-ops npm test     # inclui a integração real
npm run artefato                           # versão para o Claude em dist/
```

O projeto segue SDD: comece por [AGENTS.md](AGENTS.md) e [specs/](specs/). Segurança e privacidade estão em [SECURITY.md](SECURITY.md).

## O que ele não faz

Não envia candidatura. Não entra no LinkedIn nem o raspa: lê o alerta por e-mail que você colar.

## Terceiros

[PDF.js](docs/lib/LICENCA-pdfjs.txt) (Apache 2.0) e a fonte [Schibsted Grotesk](docs/fontes/LICENCA-schibsted.txt) (OFL).
