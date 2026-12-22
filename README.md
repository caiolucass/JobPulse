# Radar de vagas

[![CI](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml)

Reúne vagas, mostra o quanto cada uma combina com o seu currículo, gera um currículo em PDF por vaga, prepara a candidatura e avisa por notificação e e-mail. O envio é sempre seu.

React 19 (PWA) · Java 21 com Spring Boot 4 · Redis · PostgreSQL · kit Node para o [career-ops](https://github.com/career-ops-hq/career-ops)

## Rodar no computador

Precisa de Docker, Java 21, Maven e Node 22.19+.

```bash
docker compose up -d
cd backend && PORT=8080 PGPASSWORD=radar PGSSLMODE=disable DATA_KEY=$(openssl rand -base64 32) ALLOWED_EMAILS=voce@exemplo.com mvn spring-boot:run
cd frontend && npm ci && npm run dev      # em outro terminal: http://localhost:5173
```

Para entrar, crie um cliente OAuth no Google com o retorno `http://localhost:5173/api/callback/google` e passe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` ao back-end.

| Teste | Comando |
|---|---|
| Servidor | `cd backend && mvn verify` |
| Telas | `cd frontend && npm run build && npm run test:ui` |
| Kit | `npm test` |

## Publicar

Cabe nos planos gratuitos de Vercel, Neon, Upstash e Resend.

1. Importe o repositório em [vercel.com/new](https://vercel.com/new). Em Build and Deployment, o Framework Preset deve ser **Services** e a Root Directory, vazia: com outra opção, só o site sobe, sem login. Anote o endereço.
2. Em Storage, crie um **Neon** e um **Upstash for Redis** na mesma região e conecte ao projeto. As variáveis deles entram sozinhas.
3. No [Google Cloud](https://console.cloud.google.com), crie um cliente OAuth do tipo Aplicativo da Web com o retorno `https://SEU-ENDERECO/api/callback/google`. LinkedIn é opcional: [crie um app](https://www.linkedin.com/developers/apps) com OpenID Connect e o retorno `https://SEU-ENDERECO/api/callback/linkedin`.
4. No [Resend](https://resend.com), crie a conta com o e-mail que vai receber as vagas (sem domínio próprio, ele só entrega para esse) e gere uma chave.
5. Em Settings → Environment Variables, ambiente Production, preencha e faça Redeploy:

| Variável | Valor |
|---|---|
| `PORT` | `8080` |
| `APP_URL` | endereço do site, sem barra no fim |
| `ALLOWED_EMAILS` | quem pode entrar, separado por vírgula. Vazio não libera ninguém |
| `DATA_KEY` | saída de `openssl rand -base64 32`. **Guarde uma cópia**: sem ela, os dados cifrados não voltam |
| `CRON_SECRET` | saída de `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | passo 3 |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | passo 3, opcional |
| `RESEND_API_KEY` | passo 4 |
| `ALLOWED_ORIGINS` | opcional: outros sites que podem chamar a API pelo navegador |
| `AI_URL`, `AI_MODEL`, `AI_API_KEY` | opcional: IA da conta. Claude: `https://api.anthropic.com/v1` e `claude-sonnet-5-6`. Também aceita serviços no formato da OpenAI |

Para conferir, abra `https://SEU-ENDERECO/api/me`: deve aparecer `"google":true`.

### Em servidor próprio

Com Docker, `deploy/` sobe tudo: Nginx como proxy reverso e balanceador, cópias do servidor, PostgreSQL e Redis.

```bash
cp deploy/.env.example deploy/.env      # preencha
docker compose -f deploy/docker-compose.yml up -d --build --scale backend=3
```

## Instalar e receber avisos

- **Computador e Android (Chrome, Edge):** Ajustes → Instalar.
- **iPhone e iPad (Safari):** Compartilhar → Adicionar à Tela de Início. A notificação só funciona assim.

Depois, ligue em Ajustes → Avisos de vagas compatíveis, em cada aparelho.

## Kit do career-ops

Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux).

## Mais

[Segurança e privacidade](SECURITY.md) · [Arquitetura e regras do projeto](AGENTS.md) · [Especificações](specs/)

Terceiros: PDF.js (Apache 2.0) e [Schibsted Grotesk](frontend/src/ui/fonts/LICENSE-schibsted.txt) (OFL).
