# JobPulse

[![Pipeline PRD](https://github.com/caiolucass/JobPulse/actions/workflows/pipeline-prd.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/pipeline-prd.yml)
[![Pipeline development](https://github.com/caiolucass/JobPulse/actions/workflows/pipeline-development.yml/badge.svg?branch=development)](https://github.com/caiolucass/JobPulse/actions/workflows/pipeline-development.yml)

O JobPulse ajuda você a procurar emprego sem se perder no meio de tantas vagas. Ele reúne vagas, mostra o quanto cada uma combina com o seu currículo, monta um currículo em PDF feito para aquela vaga, prepara a candidatura e avisa quando aparece vaga boa, por notificação no aparelho e por e-mail.

Uma regra não muda: **quem envia a candidatura é sempre você**. O app prepara tudo e para antes do envio, para você revisar.

Ele funciona sozinho e sem custo. Se quiser, você pode usar um assistente seu depois (veja "Meu assistente (opcional)" abaixo).

Versão publicada: [www.jobpulse.com.br](https://www.jobpulse.com.br) (o endereço sem `www`, jobpulse.com.br, redireciona para ele). A entrada é aberta: qualquer pessoa entra com Google, GitHub ou conta pessoal confirmada.

O site fala **português e inglês**: toque em **PT-BR** ou **EN** no topo da tela (a escolha fica salva no aparelho; seu currículo e suas vagas não mudam). E a tela **Guia rápido**, no menu e pelo rodapé, ensina a usar e configurar o app passo a passo, nos dois idiomas.

## Como usar

1. **Entre** com Google, GitHub ou conta pessoal (e-mail + senha, com código de confirmação no e-mail). A tela de entrada tem uma opção animada para cada caminho. Conta nova entra direto, sem convite nem liberação; cada conta vê só as próprias vagas e textos. Só o dono da instalação é administrador.
2. **Conte quem você é**: em **Currículo**, informe os cargos que procura (até 4 valem), suas tecnologias, cidade e preferências — aperte Enter para cada item virar um balão — e cole o seu currículo base como texto puro ou envie o arquivo. É dele que saem todas as respostas — o app não inventa experiência, curso ou número que não esteja lá. O que falta aparece como falta, para você decidir.
3. **Busque vagas** com o botão **Buscar novas**, ou adicione uma vaga colando o link dela. Busca na Gupy, no Jobicy, no Himalayas e nos sites de carreiras Greenhouse, Lever e Ashby de empresas curadas. A estrela guarda a vaga nas **Favoritas**.
4. **Veja o que a vaga pede**: cada vaga mostra o que você já tem, o que dá para destacar e o que falta. Isso funciona sem conectar nada.
5. **Gere o currículo da vaga** e baixe o PDF. Ele usa só o que está no seu currículo base, com as palavras da vaga apenas onde o fato já existe.
6. **Revise e envie você**: o app deixa a candidatura pronta; o clique final é seu.

### Vagas do LinkedIn

O LinkedIn não permite robôs lendo o site, então o app não entra nele: você traz a vaga.

- **Pelo link:** cole em Adicionar. O app abre a vaga para você, você copia a página (Ctrl + A, Ctrl + C) e clica em **Preencher com o que copiei**.
- **Android, com o app instalado:** na vaga, Compartilhar → JobPulse.
- **Várias de uma vez:** cole o e-mail de alerta em Adicionar → Alerta do LinkedIn.

### Instalar no aparelho e receber avisos

A tela **Instalar** (`#instalar`, pelo rodapé; também em Ajustes) instala com um clique quando o navegador deixa. Nos outros, ele mostra o caminho:

- **Chrome, Edge e Brave:** um clique.
- **Firefox no Windows:** ícone Adicionar à barra de tarefas, na barra de endereço.
- **Safari no Mac:** Arquivo → Adicionar ao Dock.
- **Android:** menu do navegador → Instalar ou Adicionar à tela inicial.
- **iPhone e iPad:** Compartilhar → Adicionar à Tela de Início. A notificação só funciona assim.
- **Opera, e Firefox no Mac e no Linux:** não instalam sites; abra em um dos outros.

Depois, ligue os avisos na aba **Notificações**, em cada aparelho. Também há um resumo por e-mail. E tudo que o app avisou fica guardado na mesma aba, com as preferências embaixo do histórico: histórico do mais novo para o mais velho, com lidas e não lidas e o sino mostrando quantas faltam ler, no computador e no celular.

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
cd backend && PORT=8080 PGPASSWORD=radar PGSSLMODE=disable DATA_KEY=$(openssl rand -base64 32) ADMIN_EMAIL=voce@exemplo.com mvn spring-boot:run
cd frontend && npm ci && npm run dev      # em outro terminal: http://localhost:5173
```

Para entrar, crie um cliente OAuth no Google com o retorno `http://localhost:5173/api/callback/google` e passe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` ao servidor.

Sobre as configurações (variáveis de ambiente):

- O arquivo [`.env.example`](.env.example) da raiz é o modelo do **kit** (o programa que roda no seu computador junto do career-ops). Copie para `.env`, preencha os seus valores e nunca envie esse arquivo para o GitHub: ele pode ter chaves suas.
- O servidor (pasta `backend`) recebe as configurações pelo ambiente onde roda; a tabela em "Publicar" lista as principais.
- A tela (pasta `frontend`) não usa variável nenhuma.

A lista completa de variáveis, com o que cada uma é e onde obter, está em [`.env.example`](.env.example) (e, para servidor próprio, em [`deploy/.env.example`](deploy/.env.example)). O `.env` da raiz é só do kit local; o back-end recebe as variáveis pelo terminal, pelo painel da Vercel ou pelo `deploy/.env`. Nenhum `.env` de verdade vai para o git: o `.gitignore` cobre `.env` e variantes, `dados/`, currículo, chaves e certificados, e só os arquivos `.env.example`, sem valores reais, são versionados.

| Teste    | Comando                                                           |
| -------- | ----------------------------------------------------------------- |
| Servidor | `cd backend && mvn verify` (precisa do `docker compose up -d`)    |
| Telas    | `cd frontend && npm run lint && npm run build && npm run test:ui` |
| Kit      | `npm test`                                                        |

## Publicar a sua própria cópia

Cabe nos planos gratuitos de Vercel, Neon, Upstash e Resend.

1. Importe o repositório em [vercel.com/new](https://vercel.com/new). Em Build and Deployment, o Framework Preset deve ser **Services** e a Root Directory, vazia: com outra opção, só o site sobe, sem login. Anote o endereço.
2. No Marketplace da Vercel, instale o [Neon](https://vercel.com/marketplace/neon) e o [Upstash for Redis](https://vercel.com/marketplace/upstash) no plano Free, na região `iad1`, e conecte ao projeto só em Production. As variáveis deles entram sozinhas.
3. No [Google Cloud](https://console.cloud.google.com), crie um cliente OAuth do tipo Aplicativo da Web com o retorno `https://SEU-ENDERECO/api/callback/google`. Enquanto ele estiver em teste, inclua seu e-mail em Público-alvo → Usuários de teste. LinkedIn é opcional: [crie um app](https://www.linkedin.com/developers/apps) com OpenID Connect e o retorno `https://SEU-ENDERECO/api/callback/linkedin`.
4. No [Resend](https://resend.com), crie a conta com o e-mail que vai receber as vagas (sem domínio próprio, ele só entrega para esse) e gere uma chave com permissão Sending access. A instalação pelo Marketplace da Vercel exige domínio.
5. Em Settings → Environment Variables, preencha só em Production, com chaves e segredos no tipo **Secret**, e faça Redeploy:

| Variável                                                                                                                                        | Valor                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PORT`                                                                                                                                          | `8080`                                                                                                                                                                                                                                                                                                                               |
| `APP_URL`                                                                                                                                       | endereço do site, sem barra no fim                                                                                                                                                                                                                                                                                                   |
| `ADMIN_EMAIL`                                                                                                                                   | e-mail do único administrador (dono da instalação), que vê a seção Administração em Ajustes. A entrada é aberta para qualquer conta confirmada; usuário comum não vê Administração nem lista de usuários. Sem `ADMIN_EMAIL`, vale o primeiro e-mail de `ALLOWED_EMAILS` (legado da antiga lista de acesso; os demais não têm efeito) |
| `DATA_KEY`                                                                                                                                      | saída de `openssl rand -base64 32`. **Guarde uma cópia**: sem ela, os dados cifrados não voltam                                                                                                                                                                                                                                      |
| `CRON_SECRET`                                                                                                                                   | saída de `openssl rand -hex 32`                                                                                                                                                                                                                                                                                                      |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                                                                                                      | passo 3                                                                                                                                                                                                                                                                                                                              |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`                                                                                                  | passo 3, opcional                                                                                                                                                                                                                                                                                                                    |
| `RESEND_API_KEY`                                                                                                                                | passo 4                                                                                                                                                                                                                                                                                                                              |
| `EMAIL_FROM`                                                                                                                                    | opcional: remetente dos e-mails; sem domínio próprio, deixe o padrão do Resend                                                                                                                                                                                                                                                       |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFICATION_TEMPLATE`, `WHATSAPP_MATCHES_TEMPLATE`, `WHATSAPP_SUMMARY_TEMPLATE` | opcional: avisos pelo WhatsApp, só para quem der permissão e confirmar o número. Exige conta comercial na plataforma oficial do WhatsApp Business, número próprio e modelos aprovados (autenticação para o código, utilidade para os avisos); a plataforma cobra por mensagem entregue. Sem preencher, o canal fica desligado        |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`                                                                                          | obrigatório junto com o item acima: retorno em `<APP_URL>/api/notifications/whatsapp/webhook` para a pessoa poder parar respondendo PARAR                                                                                                                                                                                            |

> Ligar o WhatsApp é decisão do dono da instalação: a conta comercial passa por verificação da empresa, usa número dedicado (não o pessoal), começa com limite baixo de conversas por dia e tem nota de qualidade — muita gente respondendo PARAR ou denunciando pode restringir ou derrubar o número. Cada código e cada aviso entregue é cobrança da plataforma, sem teto automático no app: defina seu teto de gasto antes de abrir para todos.
> | `ALLOWED_ORIGINS` | opcional: outros sites que podem chamar a API pelo navegador |
> | `TRUST_PROXY_HEADERS` | `true` na Vercel (a plataforma sobrescreve o `x-real-ip`); sem isso o limite por endereço usa o endereço do proxy |
> | `FORWARD_HEADERS_STRATEGY` | `framework` na Vercel, junto com o item acima |
> | `AI_URL`, `AI_MODEL`, `AI_API_KEY` | opcional: IA da conta. Claude: `https://api.anthropic.com/v1` e `claude-sonnet-5-6`. Também aceita serviços no formato da OpenAI |
> | `AI_DAILY_LIMIT` | opcional: teto de chamadas de IA por dia (padrão 60) |
> | `PGHOST`, `PGHOST_UNPOOLED`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSSLMODE`, `REDIS_URL`/`KV_URL` | preenchidas pelas integrações do Neon e do Upstash no passo 2; não preencha na mão |

Para conferir, abra `/api/health` (banco e Redis em `true`) e `/api/me` (`"google":true`).

### Em servidor próprio

Com Docker, a pasta `deploy/` sobe tudo: um porteiro (Nginx) na frente de cópias do servidor, banco de dados e Redis.

```bash
cp deploy/.env.example deploy/.env      # preencha
docker compose -f deploy/docker-compose.yml up -d --build --scale backend=3
```

## Ambiente de development

Para testar sem mexer no site que está no ar, o projeto tem uma branch chamada `development`. Ela é a área de ensaio: nada que entra nela vai para produção sozinho, e os dados dela são descartáveis — pode apagar o banco de development e começar do zero sem afetar ninguém.

| Onde        | Branch            | Endereço                                                       | Para quê                                               |
| ----------- | ----------------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| Development | `development`     | https://radar-vagas-git-development-cafoxs-projects.vercel.app | Testar a versão em andamento, sempre no mesmo endereço |
| Preview     | branch de cada PR | endereço que a Vercel mostra no PR                             | Revisar uma mudança específica antes de aprovar        |
| Produção    | `main`            | https://www.jobpulse.com.br                                    | O site de verdade, que as pessoas usam                 |

O caminho de uma mudança é sempre o mesmo:

1. **Development:** a mudança entra na branch `development` (por PR, nunca direto na `main`) e a Vercel publica no endereço fixo de development. É lá que se testa com calma, com dados de teste.
2. **Preview:** cada PR também ganha o seu próprio endereço de preview na Vercel, para revisar aquela mudança isolada.
3. **Main/produção:** só depois de aprovado o PR para a `main` é que a Vercel publica em produção. Não há merge automático de `development` para `main`: quem decide é sempre uma pessoa, revisando o PR.

### Estado do development: pendente de verificação

> **Pendente explícito (spec 024):** o estado atual do ambiente
> `development` na Vercel — banco, cache, variáveis e retorno do OAuth —
> **não foi verificado** na passada dos agentes e não deve ser afirmado sem
> conferir no painel e em `/api/health` do endereço de development. O passo
> manual abaixo continua sendo o roteiro para completar/conferir; depois de
> conferir, atualize esta seção com o estado real e a data.

No plano gratuito (Hobby) da Vercel não existe ambiente customizado com nome próprio, então o development usa o ambiente Preview ligado à branch `development`, com endereço fixo de branch e protegido pelo login da Vercel. As variáveis de development devem ser próprias, separadas das de produção, sem segredo de produção copiado; e-mail de verdade desligado no development. Enquanto banco e Redis próprios não existirem e forem conferidos, não dá para afirmar que o development testa de ponta a ponta — melhor development incompleto e honesto do que development usando dados de produção.

### Passo manual único para completar/conferir o development

As ferramentas conectadas não provisionam banco/cache do Marketplace, então este passo é feito uma vez no painel, pelo dono:

1. Na Vercel, projeto `radar-vagas` → Storage/Marketplace: crie um banco Neon novo (ou uma branch `development` do Neon existente) e um Redis Upstash novo, conectando **só** ao ambiente Preview — nunca a Production — no plano gratuito e na região `iad1`. Se a conexão preencher variáveis para todo o Preview, copie os valores gerados para variáveis da branch `development` (`PGHOST`, `PGHOST_UNPOOLED`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `REDIS_URL`) e apague as de Preview genérico, para PR nenhum usar o banco de development sem querer.
2. No Google Cloud, no cliente OAuth já usado, adicione o retorno `https://radar-vagas-git-development-cafoxs-projects.vercel.app/api/callback/google`. Para o GitHub, crie um OAuth App por ambiente (development e produção) com o retorno `<endereço do ambiente>/api/callback/github` e preencha `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` nas variáveis daquele ambiente; sem isso, o botão do GitHub não aparece. A conta pessoal usa o e-mail do Resend para o código de confirmação.
3. Faça redeploy da branch `development` e confira `https://radar-vagas-git-development-cafoxs-projects.vercel.app/api/health` com banco e Redis em `true`; aí as migrações já rodaram no banco novo e dá para entrar com o e-mail do dono e testar com dados descartáveis. Registre aqui o resultado e a data.

Para trazer o que foi aprovado em produção de volta para o ensaio, abra um PR de `main` para `development` e aprove. Assim as duas branches nunca se misturam sem revisão.

## Pipelines (GitHub Actions)

Cada ambiente tem a sua pipeline, com os mesmos jobs e os valores (variables) do seu GitHub Environment:

| Pipeline                   | Quando roda                                                                                                | GitHub Environment                               |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `pipeline-development.yml` | push na branch `development` e PR aberto para `development`                                                | `development`                                    |
| `pipeline-prd.yml`         | push na `main` e PR aberto para a `main`                                                                   | `production`                                     |
| `reusable-ci.yml`          | não roda sozinha: é chamada pelas duas pipelines acima, com os jobs `backend`, `frontend`, `kit` e `image` | o que a pipeline passar                          |
| `security.yml`             | push na `main` ou na `development`, todo PR e toda segunda-feira                                           | —                                                |
| `deploy-check.yml`         | quando a Vercel termina de publicar em Production ou no Preview da branch `development`                    | `production` ou `development`, conforme o deploy |

PR aberto para outra branch que não `development`/`main` não roda pipeline de CI (só o `security.yml`); o caminho normal é PR para `development` e, depois de aprovado, PR para a `main`.

### Criar os ambientes e as variables (uma vez, no GitHub)

Em **Settings → Environments**, crie `development` e `production`. Em cada um, em **Environment variables**, crie:

| Environment   | Variable  | Valor                                                                               |
| ------------- | --------- | ----------------------------------------------------------------------------------- |
| `production`  | `APP_URL` | `https://www.jobpulse.com.br` (sem barra no fim)                                    |
| `development` | `APP_URL` | `https://radar-vagas-git-development-cafoxs-projects.vercel.app` (sem barra no fim) |

Regras para esses dois ambientes:

- **Só variable, nenhum segredo.** Jobs de push na branch rodam ligados ao environment; PR roda num environment neutro (`ci-pr`), sem os values do ambiente. Mesmo assim, segredo guardado ali ficaria ao alcance de código mergeado na branch. Segredo de verdade continua só na Vercel (tabela em "Publicar"), nunca no repositório nem nesses environments.
- **Sem required reviewers, sem wait timer e sem restrição de branch de deploy.** Com qualquer um deles, o CI de PR espera aprovação ou é bloqueado (o PR não roda a partir da `main`/`development`, e sim da referência do PR), e a pipeline para de ser automática.
- Se o environment não existir, o GitHub cria sozinho na primeira execução, mas sem `APP_URL`: o `deploy-check` de production falha (não passa sem conferir), e o de development confere o endereço que a Vercel informou no evento. Crie os dois e preencha o `APP_URL` antes de confiar no check pós-deploy.
- Se ainda existir uma variable `APP_URL` no nível do repositório (Settings → Secrets and variables → Actions), **apague-a** depois de criar as dos environments: variable de environment vence a do repositório, mas, se faltar a do environment, a do repositório entra no lugar — e o check de development acabaria conferindo o endereço de produção.

O endereço de development fica atrás do login da Vercel (Deployment Protection), então o `deploy-check` dele recebe 401/403 e avisa que pulou a conferência do app, em vez de falhar. Para conferir o development de verdade, ligue o **Protection Bypass for Automation** na Vercel e passe o segredo gerado como header `x-vercel-protection-bypass` no `deploy-check.yml` (segredo guardado num environment separado só do deploy-check, nunca no código nem no environment de CI) — isso ainda não está ligado.

### Checks obrigatórios (rulesets)

Como os jobs de CI agora rodam dentro de um workflow reutilizável chamado pelo job `ci`, os nomes dos checks ganharam o prefixo `ci / `. Atualize os rulesets da `main` e da `development` (Settings → Rules → Rulesets) para exigir estes nomes, senão o PR fica esperando checks antigos (`backend`, `frontend`, ...) que não rodam mais:

- `ci / backend`
- `ci / frontend`
- `ci / kit (ubuntu-24.04)` e `ci / kit (windows-latest)`
- `ci / image`
- `codeql (java-kotlin)`, `codeql (javascript-typescript)` e `codeql (actions)` (sem mudança)
- `dependencies` (sem mudança; só roda em PR)

As duas pipelines produzem os mesmos nomes de check, então a mesma lista serve para os dois rulesets. O `deploy-check` roda depois do deploy e não entra como check obrigatório.

## Kit do career-ops

Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux). O kit é a única porta entre o JobPulse e o career-ops: é ele que lê o seu `cv.md` e chama os scripts de lá, sem alterar a parte de sistema do career-ops.

O botão **Baixar PDF pronto** entrega o PDF compilado a partir do LaTeX gerado do texto conferido contra o seu currículo base, com fonte embutida e texto que o sistema de triagem (ATS) lê na ordem certa — inclusive no app online: aqui no site, quem compila é o servidor da sua própria conta (o currículo não vai para serviço externo nenhum); no computador, quem compila é o kit, pelo motor do career-ops (com a trava de fatos dele), tectonic ou pdflatex. Se a compilação falhar, o app baixa o PDF padrão e avisa, sem fingir que é LaTeX. O arquivo `.tex` continua disponível, discreto, em **Baixar o arquivo .tex (avançado)**. Se o currículo gerado tiver trecho sem prova no seu currículo base, o app lista os trechos e pede confirmação antes de baixar.

## Em andamento (ainda não está na versão publicada)

A passada dos agentes (analista de requisitos, PO e UI/UX — spec 024) está em
revisão local, ainda sem PR: correções de avisos/resumo, pós-login e
tutorial, candidatura em sequência, guia alinhado à tela e acessibilidade,
com avaliação completa e débitos priorizados em
[docs/avaliacao-agentes.md](docs/avaliacao-agentes.md). Só vale depois de
aprovada pelo dono (capturas desktop+mobile) e publicada pelo caminho
development → PR → `main`.

As decisões por trás disso ficam registradas em [docs/adr](docs/adr/README.md), com o estado honesto de cada uma: proposta enquanto não é aprovada e publicada, aceita depois que entra na `main`.

## Para quem desenvolve

- **Como o projeto se organiza e as regras que valem sempre:** [AGENTS.md](AGENTS.md)
- **Segurança e privacidade:** [SECURITY.md](SECURITY.md)
- **Especificações de cada mudança** (o quê e o porquê, antes do código): [specs/](specs/)
- **Decisões registradas (ADRs):** [docs/adr](docs/adr/README.md)
- **Desenho de como o sistema funciona por dentro:** [docs/system-design.md](docs/system-design.md)
- **Roteiros para assistentes de código** (skills): [.claude/skills](.claude/skills)

Tecnologias: React 19 (app instalável, PWA) · Java 21 com Spring Boot 4 · PostgreSQL · Redis · kit em Node para o career-ops.

Terceiros: PDF.js (Apache 2.0), Motion (MIT), Montserrat e Open Sans via Fontsource (OFL) e [Lucide](frontend/src/ui/fonts/LICENSE-lucide.txt) (ISC).
