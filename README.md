# Radar de vagas

[![CI](https://github.com/caiolucass/radar-vagas/actions/workflows/ci.yml/badge.svg)](https://github.com/caiolucass/radar-vagas/actions/workflows/ci.yml)
[![Segurança](https://github.com/caiolucass/radar-vagas/actions/workflows/security.yml/badge.svg)](https://github.com/caiolucass/radar-vagas/actions/workflows/security.yml)

Reúne vagas, mostra o quanto cada uma combina com o seu currículo, gera um currículo em PDF por vaga, prepara a candidatura e avisa por notificação e e-mail. O envio é sempre seu.

## Como é feito

| Parte | Tecnologia | Pasta |
|---|---|---|
| Front-end | React 19, Vite, PWA instalável no celular e no computador | `frontend/` |
| Back-end | Java 21, Spring Boot 4, Spring Security | `backend/` |
| Sessões, cache e limites | Redis (Spring Session) | |
| Dados | PostgreSQL, com o que é pessoal cifrado | `backend/src/main/resources/db` |
| Kit local | Node, servidor MCP para o [career-ops](https://github.com/career-ops-hq/career-ops) | `kit/`, `mcp/` |

O navegador fala só com o site. A Vercel entrega o React e repassa `/api/*` ao contêiner do Spring Boot, no mesmo domínio.

### Organização do código

Cada parte separa o que é regra de negócio do que é tecnologia, e as dependências apontam sempre para o domínio:

| Camada | Back-end (por contexto: `identity`, `jobs`, `notification`, `assistant`) | Front-end (`frontend/src`) |
|---|---|---|
| Domínio | `domain/`: regras e portas, sem banco nem HTTP | `domain/`: funções puras, também usadas pelo kit |
| Aplicação | `application/`: casos de uso | `application/`: casos de uso e estado |
| Infraestrutura | `infrastructure/`: PostgreSQL, Redis, Gupy, Resend, IA | `infrastructure/`: API, IndexedDB, IA, kit |
| Entrada | `web/`: controladores | `ui/`: páginas e componentes |

O código está em inglês. Ficam em português os textos da tela e os campos gravados (`cargo`, `empresa`, `vagas/`...): são o formato dos dados que já existem no aparelho, no Claude e nas cópias baixadas.

## Colocar no ar, de graça

Tudo cabe nos planos gratuitos de Vercel, Neon, Upstash e Resend. Contêineres e projetos com vários serviços estão em beta na Vercel. Reserve uns 40 minutos.

1. **Projeto.** Em [vercel.com/new](https://vercel.com/new), importe este repositório. O `vercel.json` já descreve os dois serviços. O primeiro deploy sobe o site, mas `/api` só funciona depois dos passos seguintes. Anote o endereço, por exemplo `https://radar-vagas.vercel.app`.
2. **PostgreSQL e Redis.** No projeto, em Storage, crie um **Neon** e um **Upstash for Redis**, os dois na mesma região das funções. Conecte ao projeto: as variáveis `PG*` e `KV_*` entram sozinhas.
3. **Login com Google.** Em [console.cloud.google.com](https://console.cloud.google.com), crie um projeto, configure a tela de consentimento e crie um ID de cliente OAuth do tipo Aplicativo da Web. URI de redirecionamento: `https://SEU-ENDERECO/api/callback/google`.
4. **Login com LinkedIn** (opcional). Em [linkedin.com/developers](https://www.linkedin.com/developers/apps), crie um app, peça o produto **Sign In with LinkedIn using OpenID Connect** e cadastre `https://SEU-ENDERECO/api/callback/linkedin`. O LinkedIn exige ligar o app a uma página de empresa.
5. **E-mail.** Em [resend.com](https://resend.com), crie a conta **com o mesmo e-mail que vai receber as vagas** e gere uma chave. Sem domínio próprio, o Resend só entrega para esse e-mail.
6. **Variáveis.** Em Settings → Environment Variables, ambiente Production, marcando os segredos como Sensitive:

| Variável | Valor |
|---|---|
| `PORT` | `8080` |
| `APP_URL` | o endereço do site, sem barra no fim |
| `ALLOWED_EMAILS` | quem pode entrar, separado por vírgula. Vazio não libera ninguém |
| `DATA_KEY` | saída de `openssl rand -base64 32`. **Guarde uma cópia**: sem ela, os dados cifrados não voltam |
| `CRON_SECRET` | outra saída de `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | do passo 3 |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | do passo 4 |
| `RESEND_API_KEY` | do passo 5 |
| `AI_URL`, `AI_MODEL`, `AI_API_KEY` | opcional: a IA da conta. Muse: `https://api.meta.ai/v1` e `muse-spark-1.3` |

7. **Publicar.** Em Deployments, faça Redeploy. Abra `https://SEU-ENDERECO/api/me`: deve aparecer `"google":true`. Depois entre no site.
8. **Conferência automática.** No GitHub, em Settings → Secrets and variables → Actions → Variables, crie `APP_URL` com o endereço. A cada publicação, a pipeline confere o site.

Sem uso, o contêiner dorme; o primeiro acesso depois disso demora alguns segundos. O app abre antes, com a cópia que está no aparelho.

### Avisos

Uma vez por dia útil, entre 8h e 9h de Brasília, o servidor busca vagas e avisa só quando há alguma compatível. Ligue em Ajustes → Avisos de vagas compatíveis:

- **Notificação neste aparelho:** chega mesmo com o app fechado. Ligue em cada aparelho. Não precisa de conta nem de chave: o servidor cria as dele no primeiro uso. No iPhone e no iPad, só funciona com o app na Tela de Início.
- **E-mail:** depende do passo 5.

## Instalar no celular ou no computador

- **Android ou computador (Chrome, Edge):** Ajustes → Instalar, ou o menu do navegador → Instalar app.
- **iPhone ou iPad (Safari):** Compartilhar → Adicionar à Tela de Início.

## Usar outra IA

Em Ajustes → Inteligência artificial: Muse, OpenRouter, OpenAI, Ollama no seu computador ou a IA da conta. As três primeiras usam a sua chave, guardada no aparelho. Na IA da conta, a chave fica no servidor, o que também resolve serviços que não aceitam chamadas do navegador. A Meta não libera a API do Muse em todos os países; o OpenRouter é o caminho alternativo.

## Desenvolver

```bash
docker compose up -d
cd backend && PORT=8080 PGPASSWORD=radar PGSSLMODE=disable DATA_KEY=$(openssl rand -base64 32) ALLOWED_EMAILS=voce@exemplo.com mvn spring-boot:run
cd frontend && npm ci && npm run dev      # http://localhost:5173
```

Para entrar em desenvolvimento, crie um cliente OAuth separado com `http://localhost:5173/api/callback/google`.

| Teste | Comando |
|---|---|
| Servidor, com Redis e PostgreSQL reais | `cd backend && mvn verify` |
| Telas, acessibilidade e uso sem internet | `cd frontend && npm run build && npm run test:ui` |
| Kit | `npm test` |

### Pipelines

- **CI:** em cada pull request e na `main`, compila e testa back, front e kit (Linux e Windows), monta a imagem e confere que ela sobe sem root e com disco só de leitura.
- **Segurança:** CodeQL em Java, JavaScript e nas próprias pipelines, em cada mudança na `main`, em pull requests e toda segunda. Dependência nova com falha grave barra o pull request.
- **Conferir produção:** quando a Vercel publica, confere site, servidor, cabeçalhos e que os dados seguem fechados.
- **Dependabot:** propõe atualizações toda semana.

## Kit para o computador

Liga o app ao career-ops. Precisa de Node 22.19+ e Git. Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux). O instalador confere se o career-ops é exatamente a versão 2.0.0 e não sobrescreve arquivos seus.

Para usar outra IA pelo kit, preencha `RADAR_IA_URL`, `RADAR_IA_MODELO` e `RADAR_IA_CHAVE` no `.env`. O kit também é um servidor MCP:

```json
{ "mcpServers": { "radar-vagas": { "command": "node", "args": ["/caminho/para/radar-vagas/mcp/server.mjs"] } } }
```

`npm run scan` varre os portais e avisa no computador; agende com o Agendador de Tarefas ou o cron.

O mesmo front também roda como artefato dentro do Claude: `cd frontend && npm run build:claude`.

## O que ele não faz

Não envia candidatura. Não entra no LinkedIn nem o raspa: o login com LinkedIn serve só para saber quem é você.

Segurança e privacidade: [SECURITY.md](SECURITY.md). Regras do projeto: [AGENTS.md](AGENTS.md) e [specs/](specs/).

Terceiros: PDF.js (Apache 2.0) e a fonte [Schibsted Grotesk](frontend/src/ui/fonts/LICENSE-schibsted.txt) (OFL).
