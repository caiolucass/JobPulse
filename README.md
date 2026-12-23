# JobPulse

[![CI](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml)

O JobPulse ajuda você a procurar emprego sem se perder no meio de tantas vagas. Ele reúne vagas, mostra o quanto cada uma combina com o seu currículo, monta um currículo em PDF feito para aquela vaga, prepara a candidatura e avisa quando aparece vaga boa, por notificação no aparelho e por e-mail.

Uma regra não muda: **quem envia a candidatura é sempre você**. O app prepara tudo e para antes do envio, para você revisar.

Ele funciona sozinho e sem custo. Se quiser, você pode usar um assistente seu depois (veja "Meu assistente (opcional)" abaixo).

Versão publicada: [jobpulse-caio.vercel.app](https://jobpulse-caio.vercel.app). A entrada é só para e-mails liberados pelo dono.

## Como usar

1. **Entre** com sua conta do Google (ou do LinkedIn, se estiver ligado). O app não vê a sua senha.
2. **Conte quem você é**: em Ajustes, informe os cargos que procura e cole o seu currículo base. É dele que saem todas as respostas — o app não inventa experiência, curso ou número que não esteja lá. O que falta aparece como falta, para você decidir.
3. **Busque vagas** com o botão de buscar novas, ou adicione uma vaga colando o link dela. Funciona com Gupy, Greenhouse, Lever, Ashby e Jobicy. A estrela guarda a vaga nas **Favoritas**.
4. **Veja o que a vaga pede**: cada vaga mostra o que você já tem, o que dá para destacar e o que falta. Isso funciona sem conectar nada.
5. **Gere o currículo da vaga** e baixe o PDF. Ele usa só o que está no seu currículo base, com as palavras da vaga apenas onde o fato já existe.
6. **Revise e envie você**: o app deixa a candidatura pronta; o clique final é seu.

### Vagas do LinkedIn

O LinkedIn não permite robôs lendo o site, então o app não entra nele: você traz a vaga.

- **Pelo link:** cole em Adicionar. O app abre a vaga para você, você copia a página (Ctrl + A, Ctrl + C) e clica em **Preencher com o que copiei**.
- **Android, com o app instalado:** na vaga, Compartilhar → JobPulse.
- **Várias de uma vez:** cole o e-mail de alerta em Adicionar → Alerta do LinkedIn.

### Instalar no aparelho e receber avisos

O botão Instalar, no menu e na tela de entrada, instala com um clique quando o navegador deixa. Nos outros, ele mostra o caminho:

- **Chrome, Edge e Brave:** um clique.
- **Firefox no Windows:** ícone Adicionar à barra de tarefas, na barra de endereço.
- **Safari no Mac:** Arquivo → Adicionar ao Dock.
- **Android:** menu do navegador → Instalar ou Adicionar à tela inicial.
- **iPhone e iPad:** Compartilhar → Adicionar à Tela de Início. A notificação só funciona assim.
- **Opera, e Firefox no Mac e no Linux:** não instalam sites; abra em um dos outros.

Depois, ligue os avisos em Ajustes → Avisos de vagas compatíveis, em cada aparelho. Também há um resumo por e-mail. E tudo que o app avisou fica guardado na tela **Avisos**, a central de notificações: histórico do mais novo para o mais velho, com lidas e não lidas e o sino mostrando quantas faltam ler, no computador e no celular.

## Meu assistente (opcional)

Você não precisa de chave para usar o JobPulse. Sem chave, quem trabalha é o **career-ops**, a fonte do projeto: ele guarda os fatos no seu currículo base e o método de comparar cada vaga requisito a requisito, reorganizar só o que já existe e preparar os textos parando antes do envio.

Em Ajustes → **Meu assistente (opcional)** há dois caminhos:

1. **Usar o career-ops — sem chave (padrão):** os mesmos botões em cada vaga — analisar, gerar o currículo e preparar a candidatura — funcionam dentro do app, de graça, sem copiar e colar em outro assistente. Aqui no site, o JobPulse usa o método do career-ops com o currículo salvo na sua conta. No computador, com o kit ligado, ele usa também os arquivos e os scripts do seu career-ops: a nota da análise é conferida lá e o currículo gerado é salvo e conferido lá, com a trava de fatos dele.
2. **Conectar com uma chave — avançado:** dentro do app, dá para ligar o Claude, a OpenAI, o OpenRouter, o Muse ou um assistente no seu computador, como o Ollama, para textos mais elaborados. A chave é sua e o uso é cobrado pelo serviço escolhido (o plano Pro do Claude, por exemplo, não inclui esse uso). Sem chave, sem saldo ou com o assistente fora do ar, o career-ops entrega a versão dele, de graça, e o app diz o motivo em linguagem simples.

Também dá para o seu agente se conectar ao JobPulse (o caminho inverso, já que a assinatura do assistente não vira chave para o app chamar): o servidor MCP local é somente leitura por padrão e só grava, lê o currículo inteiro ou chama outra IA com a sua aprovação na hora. Como conectar, os escopos, o modelo do navegador e o do seu computador (Ollama) estão em [docs/conectar-assistente.md](docs/conectar-assistente.md), em pt-BR e EN.

O que só roda no seu computador é a parte que mexe nos arquivos do seu career-ops — sincronizar as vagas com ele, varrer os portais configurados lá e salvar o currículo lá — porque o site não alcança esses arquivos. Veja "Kit do career-ops" abaixo.

Em qualquer caminho valem as mesmas regras: o app prepara, você aprova; nada é enviado sozinho; nenhum fato é inventado; e texto de vaga, e-mail ou página é tratado como informação, nunca como ordem.

## Rodar no seu computador

Para desenvolver ou testar. Precisa de Docker, Java 21, Maven e Node 22.19 ou mais novo.

```bash
docker compose up -d
cd backend && PORT=8080 PGPASSWORD=radar PGSSLMODE=disable DATA_KEY=$(openssl rand -base64 32) ALLOWED_EMAILS=voce@exemplo.com mvn spring-boot:run
cd frontend && npm ci && npm run dev      # em outro terminal: http://localhost:5173
```

Para entrar, crie um cliente OAuth no Google com o retorno `http://localhost:5173/api/callback/google` e passe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` ao servidor.

Sobre as configurações (variáveis de ambiente):

- O arquivo [`.env.example`](.env.example) da raiz é o modelo do **kit** (o programa que roda no seu computador junto do career-ops). Copie para `.env`, preencha os seus valores e nunca envie esse arquivo para o GitHub: ele pode ter chaves suas.
- O servidor (pasta `backend`) recebe as configurações pelo ambiente onde roda; a tabela em "Publicar" lista as principais.
- A tela (pasta `frontend`) não usa variável nenhuma.

A lista completa de variáveis, com o que cada uma é e onde obter, está em [`.env.example`](.env.example) (e, para servidor próprio, em [`deploy/.env.example`](deploy/.env.example)). O `.env` da raiz é só do kit local; o back-end recebe as variáveis pelo terminal, pelo painel da Vercel ou pelo `deploy/.env`. Nenhum `.env` de verdade vai para o git: o `.gitignore` cobre `.env` e variantes, `dados/`, currículo, chaves e certificados, e só os arquivos `.env.example`, sem valores reais, são versionados.

| Teste | Comando |
|---|---|
| Servidor | `cd backend && mvn verify` (precisa do `docker compose up -d`) |
| Telas | `cd frontend && npm run lint && npm run build && npm run test:ui` |
| Kit | `npm test` |

## Publicar a sua própria cópia

Cabe nos planos gratuitos de Vercel, Neon, Upstash e Resend.

1. Importe o repositório em [vercel.com/new](https://vercel.com/new). Em Build and Deployment, o Framework Preset deve ser **Services** e a Root Directory, vazia: com outra opção, só o site sobe, sem login. Anote o endereço.
2. No Marketplace da Vercel, instale o [Neon](https://vercel.com/marketplace/neon) e o [Upstash for Redis](https://vercel.com/marketplace/upstash) no plano Free, na região `iad1`, e conecte ao projeto só em Production. As variáveis deles entram sozinhas.
3. No [Google Cloud](https://console.cloud.google.com), crie um cliente OAuth do tipo Aplicativo da Web com o retorno `https://SEU-ENDERECO/api/callback/google`. Enquanto ele estiver em teste, inclua seu e-mail em Público-alvo → Usuários de teste. LinkedIn é opcional: [crie um app](https://www.linkedin.com/developers/apps) com OpenID Connect e o retorno `https://SEU-ENDERECO/api/callback/linkedin`.
4. No [Resend](https://resend.com), crie a conta com o e-mail que vai receber as vagas (sem domínio próprio, ele só entrega para esse) e gere uma chave com permissão Sending access. A instalação pelo Marketplace da Vercel exige domínio.
5. Em Settings → Environment Variables, preencha só em Production, com chaves e segredos no tipo **Secret**, e faça Redeploy:

| Variável | Valor |
|---|---|
| `PORT` | `8080` |
| `APP_URL` | endereço do site, sem barra no fim |
| `ALLOWED_EMAILS` | reserva de quem pode entrar, separado por vírgula; o primeiro e-mail é o dono e libera os demais em Ajustes → Quem pode entrar. Vazio não libera ninguém |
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

Com Docker, a pasta `deploy/` sobe tudo: um porteiro (Nginx) na frente de cópias do servidor, banco de dados e Redis.

```bash
cp deploy/.env.example deploy/.env      # preencha
docker compose -f deploy/docker-compose.yml up -d --build --scale backend=3
```

## Ambiente de development

Para testar sem mexer no site que está no ar, o projeto tem uma branch chamada `development`. Ela é a área de ensaio: nada que entra nela vai para produção sozinho.

| Onde | Branch | Endereço | Para quê |
|---|---|---|---|
| Development | `development` | https://radar-vagas-git-development-cafoxs-projects.vercel.app | Testar a versão em andamento, sempre no mesmo endereço |
| Preview | branch de cada PR | endereço que a Vercel mostra no PR | Revisar uma mudança específica antes de aprovar |
| Produção | `main` | https://jobpulse-caio.vercel.app | O site de verdade, que as pessoas usam |

O caminho de uma mudança é sempre o mesmo:

1. **Development:** a mudança entra na branch `development` (por PR, nunca direto na `main`) e a Vercel publica no endereço fixo de development. É lá que se testa com calma.
2. **Preview:** cada PR também ganha o seu próprio endereço de preview na Vercel, para revisar aquela mudança isolada.
3. **Main/produção:** só depois de aprovado o PR para a `main` é que a Vercel publica em produção. Não há merge automático de `development` para `main`: quem decide é sempre uma pessoa, revisando o PR.

Detalhes que valem saber:

- No plano gratuito (Hobby) da Vercel não existe ambiente customizado com nome próprio, então o development usa o ambiente Preview ligado à branch `development`, com endereço fixo de branch. O efeito prático é o mesmo: endereço estável, separado de produção e protegido pelo login da Vercel.
- As variáveis de development são próprias, separadas das de produção: `APP_URL` aponta para o endereço de development, `ALLOWED_EMAILS` libera só o dono, e `DATA_KEY` e `CRON_SECRET` foram gerados novos para esse ambiente. Nenhum segredo de produção foi copiado.
- Banco de dados, Redis e e-mail de development ainda não estão ligados: as variáveis `PG*`/`REDIS_URL` e a `RESEND_API_KEY` de produção não foram reaproveitadas de propósito. Para o development funcionar por inteiro, falta criar um banco/Redis próprios (por exemplo, uma branch do Neon e um Redis separado no Marketplace da Vercel) e preencher essas variáveis só no ambiente Preview da branch `development`.
- A entrada com Google no development usa, por enquanto, o mesmo cliente OAuth do Preview. Para entrar por lá, o endereço de retorno `https://radar-vagas-git-development-cafoxs-projects.vercel.app/api/callback/google` precisa estar cadastrado no cliente OAuth do Google Cloud.
- Para trazer o que foi aprovado em produção de volta para o ensaio, abra um PR de `main` para `development` e aprove. Assim as duas branches nunca se misturam sem revisão.

## Kit do career-ops

Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux). O kit é a única porta entre o JobPulse e o career-ops: é ele que lê o seu `cv.md` e chama os scripts de lá, sem alterar a parte de sistema do career-ops.

O botão **Baixar PDF (LaTeX)** entrega o PDF compilado a partir do LaTeX gerado do texto conferido contra o seu currículo base, com fonte embutida e texto que o sistema de triagem (ATS) lê na ordem certa — inclusive no app online: aqui no site, quem compila é o servidor da sua própria conta (o currículo não vai para serviço externo nenhum); no computador, quem compila é o kit, pelo motor do career-ops (com a trava de fatos dele), tectonic ou pdflatex. Se a compilação falhar, o app baixa o PDF padrão e avisa, sem fingir que é LaTeX. O arquivo `.tex` continua disponível em **Baixar .tex**.

## Em andamento (ainda não está na versão publicada)

Estas melhorias estão em revisão ou em preparação e só valem depois de aprovadas e publicadas:

- **Quadro do desenho do sistema no FigJam**, aviso em endereço desconhecido e "entrada" no lugar de "login" em textos da tela: [PR #35](https://github.com/caiolucass/JobPulse/pull/35), em revisão.
- **Regras de proteção contra ordens escondidas em vagas e e-mails** e um **caminho mais simples para conectar um assistente**: em preparação, ainda sem PR.

Já publicados e valendo: o currículo em PDF legível pelos sistemas das empresas (ATS) com versão em LaTeX pelo kit ([PR #27](https://github.com/caiolucass/JobPulse/pull/27)), o desenho de como o sistema funciona por dentro, documentado em [docs/system-design.md](docs/system-design.md), com a marca do topo como atalho para as vagas ([PR #28](https://github.com/caiolucass/JobPulse/pull/28)), e a central de notificações com sino, histórico, som e animação do botão de sincronizar ([PR #34](https://github.com/caiolucass/JobPulse/pull/34)).

As decisões por trás disso ficam registradas em [docs/adr](docs/adr/README.md), com o estado honesto de cada uma: proposta enquanto não é aprovada e publicada, aceita depois que entra na `main`.

## Para quem desenvolve

- **Como o projeto se organiza e as regras que valem sempre:** [AGENTS.md](AGENTS.md)
- **Segurança e privacidade:** [SECURITY.md](SECURITY.md)
- **Especificações de cada mudança** (o quê e o porquê, antes do código): [specs/](specs/)
- **Decisões registradas (ADRs):** [docs/adr](docs/adr/README.md)
- **Desenho de como o sistema funciona por dentro:** [docs/system-design.md](docs/system-design.md)
- **Roteiros para assistentes de código** (skills): [.claude/skills](.claude/skills)

Tecnologias: React 19 (app instalável, PWA) · Java 21 com Spring Boot 4 · PostgreSQL · Redis · kit em Node para o career-ops.

Terceiros: PDF.js (Apache 2.0), Motion (MIT) e [Schibsted Grotesk](frontend/src/ui/fonts/LICENSE-schibsted.txt) (OFL).
