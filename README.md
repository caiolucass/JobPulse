# JobPulse

[![CI](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml)

Reúne vagas, mostra o quanto cada uma combina com o seu currículo, gera um currículo em PDF por vaga, prepara a candidatura e avisa por notificação e e-mail. O envio é sempre seu.

React 19 com [Motion](https://motion.dev) (PWA) · Java 21 com Spring Boot 4 · Redis · PostgreSQL · kit Node para o [career-ops](https://github.com/career-ops-hq/career-ops)

## Rodar no computador

Precisa de Docker, Java 21, Maven e Node 22.19+.

```bash
docker compose up -d
cd backend && PORT=8080 PGPASSWORD=radar PGSSLMODE=disable DATA_KEY=$(openssl rand -base64 32) ALLOWED_EMAILS=voce@exemplo.com mvn spring-boot:run
cd frontend && npm ci && npm run dev      # em outro terminal: http://localhost:5173
```

Para entrar, crie um cliente OAuth no Google com o retorno `http://localhost:5173/api/callback/google` e passe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` ao back-end.

A lista completa de variáveis, com o que cada uma é e onde obter, está em [`.env.example`](.env.example) (e, para servidor próprio, em [`deploy/.env.example`](deploy/.env.example)). O `.env` da raiz é só do kit local; o back-end recebe as variáveis pelo terminal, pelo painel da Vercel ou pelo `deploy/.env`. Nenhum `.env` de verdade vai para o git: o `.gitignore` cobre `.env` e variantes, `dados/`, currículo, chaves e certificados, e só os arquivos `.env.example`, sem valores reais, são versionados.

| Teste | Comando |
|---|---|
| Servidor | `cd backend && mvn verify` |
| Telas | `cd frontend && npm run build && npm run test:ui` |
| Kit | `npm test` |

## Publicar

Cabe nos planos gratuitos de Vercel, Neon, Upstash e Resend. Em produção: [jobpulse-caio.vercel.app](https://jobpulse-caio.vercel.app), com entrada só para e-mails liberados.

1. Importe o repositório em [vercel.com/new](https://vercel.com/new). Em Build and Deployment, o Framework Preset deve ser **Services** e a Root Directory, vazia: com outra opção, só o site sobe, sem login. Anote o endereço.
2. No Marketplace da Vercel, instale o [Neon](https://vercel.com/marketplace/neon) e o [Upstash for Redis](https://vercel.com/marketplace/upstash) no plano Free, na região `iad1`, e conecte ao projeto só em Production. As variáveis deles entram sozinhas.
3. No [Google Cloud](https://console.cloud.google.com), crie um cliente OAuth do tipo Aplicativo da Web com o retorno `https://SEU-ENDERECO/api/callback/google`. Enquanto ele estiver em teste, inclua seu e-mail em Público-alvo → Usuários de teste. LinkedIn é opcional: [crie um app](https://www.linkedin.com/developers/apps) com OpenID Connect e o retorno `https://SEU-ENDERECO/api/callback/linkedin`.
4. No [Resend](https://resend.com), crie a conta com o e-mail que vai receber as vagas (sem domínio próprio, ele só entrega para esse) e gere uma chave com permissão Sending access. A instalação pelo Marketplace da Vercel exige domínio.
5. Em Settings → Environment Variables, preencha só em Production, com chaves e segredos no tipo **Secret**, e faça Redeploy:

| Variável | Valor |
|---|---|
| `PORT` | `8080` |
| `APP_URL` | endereço do site, sem barra no fim |
| `ALLOWED_EMAILS` | reserva de quem pode entrar, separado por vírgula; o primeiro e-mail é o dono e libera os demais em Ajustes → Quem pode entrar; os demais e-mails da reserva são espelhados na lista do app na subida, então dá para enxugar a reserva para só o dono depois. Vazio não libera ninguém |
| `DATA_KEY` | saída de `openssl rand -base64 32`. **Guarde uma cópia**: sem ela, os dados cifrados não voltam |
| `CRON_SECRET` | saída de `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | passo 3 |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | passo 3, opcional |
| `RESEND_API_KEY` | passo 4 |
| `EMAIL_FROM` | opcional: remetente dos e-mails; sem domínio próprio, deixe o padrão do Resend |
| `ALLOWED_ORIGINS` | opcional: outros sites que podem chamar a API pelo navegador |
| `TRUST_PROXY_HEADERS` | `true` na Vercel (a plataforma sobrescreve o `x-real-ip`); sem isso o limite por endereço usa o endereço do proxy |
| `FORWARD_HEADERS_STRATEGY` | `framework` na Vercel, junto com o item acima |
| `AI_URL`, `AI_MODEL`, `AI_API_KEY` | opcional: IA da conta. Claude: `https://api.anthropic.com/v1` e `claude-sonnet-5-6`. Também aceita serviços no formato da OpenAI |
| `AI_DAILY_LIMIT` | opcional: teto de chamadas de IA por dia (padrão 60) |
| `PGHOST`, `PGHOST_UNPOOLED`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSSLMODE`, `REDIS_URL`/`KV_URL` | preenchidas pelas integrações do Neon e do Upstash no passo 2; não preencha na mão |

Para conferir, abra `/api/health` (banco e Redis em `true`) e `/api/me` (`"google":true`).

### Em servidor próprio

Com Docker, `deploy/` sobe tudo: Nginx como proxy reverso e balanceador, cópias do servidor, PostgreSQL e Redis.

```bash
cp deploy/.env.example deploy/.env      # preencha
docker compose -f deploy/docker-compose.yml up -d --build --scale backend=3
```

## Instalar e receber avisos

O botão Instalar, no menu e na tela de entrada, instala com um clique quando o navegador deixa. Nos outros, mostra o caminho:

- **Chrome, Edge e Brave:** um clique.
- **Firefox no Windows:** ícone Adicionar à barra de tarefas, na barra de endereço.
- **Safari no Mac:** Arquivo → Adicionar ao Dock.
- **Android:** menu do navegador → Instalar ou Adicionar à tela inicial.
- **iPhone e iPad:** Compartilhar → Adicionar à Tela de Início. A notificação só funciona assim.
- **Opera, e Firefox no Mac e no Linux:** não instalam sites; abra em um dos outros.

Depois, ligue em Ajustes → Avisos de vagas compatíveis, em cada aparelho.

## O que a vaga pede

Cada vaga mostra o que você já tem, o que dá para destacar e o que falta, pela mesma regra do `jd-skill-gap` do career-ops. Funciona sem IA. O que falta nunca entra no currículo sozinho.

## Sites de vagas

**Buscar novas** e a busca diária procuram pelos cargos do seu perfil:

- **Gupy:** portal público.
- **Jobicy:** servidor MCP oficial, sem login. Traz vagas remotas abertas a quem mora no Brasil, quase sempre em inglês. Só busca cargos que citam uma tecnologia ("Desenvolvedor Java") e só guarda as que combinam com você.

No Claude Code, o `.mcp.json` também liga a Gupy, o Jobicy e o Himalayas, pelos MCPs oficiais, para você pesquisar conversando.

Portal novo: uma classe que implementa `JobBoard`, listada em `JobsConfig`. Se ele tiver MCP, use o `McpClient`.

A estrela em cada vaga a guarda no filtro **Favoritas**.

## Adicionar pelo link

Cole o link em Adicionar e o app preenche cargo, empresa, local e descrição. Funciona com Gupy, Greenhouse, Lever, Ashby e Jobicy. A lista fica em `PublicJobPages`: o servidor não abre outros endereços.

## Vagas do LinkedIn

O LinkedIn não permite robôs lendo o site, então o app não entra nele: você traz a vaga.

- **Pelo link:** cole em Adicionar. O app abre a vaga para você, você copia a página (Ctrl + A, Ctrl + C) e clica em **Preencher com o que copiei**. Se o endereço traz cargo e empresa, ele também procura a mesma vaga na Gupy.
- **Android, com o app instalado:** na vaga, Compartilhar → JobPulse.
- **Várias de uma vez:** cole o e-mail de alerta em Adicionar → Alerta do LinkedIn.

Em **Salvar e gerar currículo**, o app monta um currículo para a vaga, só com o que está no seu currículo base, pronto para baixar em PDF com texto que o sistema de triagem (ATS) lê na ordem certa — ou em LaTeX (`.tex`), para compilar no kit ou no seu computador. Pelo kit, `salvar_curriculo` com `formato: "latex"` já entrega o PDF compilado onde houver motor (o do career-ops, tectonic ou pdflatex).

## Com ou sem IA

O app funciona **sem IA, sem chave e sem custo**: por regras, no próprio aparelho, ele dá a nota, mostra o que falta, põe na frente o que a vaga pede e monta o rascunho da candidatura, sempre com as suas palavras.

Em Ajustes → Inteligência artificial dá para ligar o Claude, a OpenAI, o OpenRouter, o Muse ou uma IA local, como o Ollama. A API é cobrada pelo serviço, e o plano Pro do Claude não a inclui. A chave é opcional: sem ela, sem saldo ou com a IA fora do ar, o app entrega a própria versão e diz o motivo. Em cada vaga, **Usar a minha IA, sem chave** copia o pedido para você colar no site do Muse, do Claude ou do ChatGPT e trazer a resposta de volta.

## Kit do career-ops

Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux).

## Mais

[Segurança e privacidade](SECURITY.md) · [Arquitetura e regras do projeto](AGENTS.md) · [Especificações](specs/)

Terceiros: PDF.js (Apache 2.0), Motion (MIT) e [Schibsted Grotesk](frontend/src/ui/fonts/LICENSE-schibsted.txt) (OFL).
