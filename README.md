# JobPulse

[![CI](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/ci.yml)
[![Security](https://github.com/caiolucass/JobPulse/actions/workflows/security.yml/badge.svg)](https://github.com/caiolucass/JobPulse/actions/workflows/security.yml)

O JobPulse ajuda você a procurar emprego sem se perder no meio de tantas vagas. Ele reúne vagas, mostra o quanto cada uma combina com o seu currículo, monta um currículo em PDF feito para aquela vaga, prepara a candidatura e avisa quando aparece vaga boa, por notificação no aparelho e por e-mail.

Uma regra não muda: **quem envia a candidatura é sempre você**. O app prepara tudo e para antes do envio, para você revisar.

Ele funciona sozinho e sem custo. Se quiser, você pode usar um assistente seu depois (veja "Meu assistente (opcional)" abaixo).

Versão publicada: [www.jobpulse.com.br](https://www.jobpulse.com.br) (o endereço sem `www`, jobpulse.com.br, redireciona para ele). A entrada é aberta: qualquer pessoa entra com Google, GitHub ou conta pessoal confirmada.

O site fala **português e inglês**: toque em **PT-BR** ou **EN** no topo da tela (a escolha fica salva no aparelho; seu currículo e suas vagas não mudam). E a tela **Guia rápido**, no menu e pelo rodapé, ensina a usar e configurar o app passo a passo, nos dois idiomas.

## Como usar

1. **Entre** com Google, GitHub ou conta pessoal (e-mail + senha, com código de confirmação no e-mail). A tela de entrada tem uma opção animada para cada caminho. Conta nova entra direto, sem convite nem liberação; cada conta vê só as próprias vagas e textos. Só o dono da instalação é administrador. No primeiro acesso, um **tutorial guiado por ação** ensina fazendo — perfil, currículo, primeira busca e primeira favorita — e a conta só usa o site de verdade depois de cumprir os passos.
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

## System design (como o sistema é montado)

O desenho inteiro, em resumo. O detalhe de cada peça, dos fluxos e dos gaps
conhecidos está em [docs/system-design.md](docs/system-design.md); quando algo
aqui divergir do código, o código vence.

A ideia: o [career-ops](https://github.com/career-ops-hq/career-ops) é o
**motor e a fonte** (método de analisar vaga requisito a requisito, reorganizar
só fatos que já existem e parar antes do envio); o JobPulse é a **camada
simples por cima** — telas em português e inglês sem jargão, contas, vagas,
avisos e o currículo em PDF. Sem chave nenhuma, quem trabalha é o career-ops;
com chave, o assistente da pessoa alimenta o mesmo motor, com as mesmas travas.

### Visão geral — desenho simples, com ícones reais (animado)

![System design simples do JobPulse: pessoa, app, API Java, busca e análise, salva e avisa, pessoa envia](docs/system-design.svg)

O desenho é animado, segue um fluxo só, da esquerda para a direita, e usa
os ícones reais das ferramentas (React, Vite, Java, Spring Boot, Resend,
LaTeX, Google, GitHub, Vercel, PostgreSQL, Redis e Node.js).
Fonte editável no draw.io, em duas páginas simples:
[docs/system-design.drawio](docs/system-design.drawio)
(abrir em [app.diagrams.net](https://app.diagrams.net)).

- **O servidor não guarda estado**: sessão, limites, travas e cache ficam no
  Redis, então dá para subir quantas cópias precisar. Na Vercel, a plataforma
  faz o proxy e o balanceamento; em servidor próprio, a pasta `deploy/` põe o
  Nginx na frente de várias cópias, com banco e Redis ao lado.
- **Dado pessoal é gravado cifrado** no PostgreSQL e nunca vai para log.
  Currículos, candidaturas e vagas não vão para o cache do servidor.
- **No aparelho**, a cópia local (IndexedDB) permite usar sem internet e
  sincroniza quando a conexão volta. A nota da vaga, o que falta e o rascunho
  da candidatura são calculados no próprio aparelho, por regras, sem IA e sem
  custo; a IA é opcional e, quando falha, o app entrega a própria versão e diz
  o motivo em linguagem simples.
- **Um portal, canal ou conta com erro não para os outros**, e a causa aparece
  para a pessoa. `/api/health` diz se banco e Redis respondem.
- **LinkedIn não é lido por robô**: a vaga chega pelo que a pessoa traz (link,
  página copiada, alerta por e-mail ou compartilhar no Android).
- **A entrada é aberta**: qualquer pessoa entra com Google, GitHub ou conta
  pessoal confirmada; só o dono da instalação é administrador, e usuário comum
  nunca vê a lista de usuários — nem na tela, nem no servidor. No primeiro
  acesso, um tutorial guiado por ação ensina a usar o site fazendo: só depois
  de cumprir os passos a conta usa o app de verdade.

### Modelagem de dados — desenho simples, com ícones reais (animado)

![Modelagem de dados simples do JobPulse: conta, documentos cifrados, vagas e currículos, avisos, pessoa envia](docs/modelagem-dados.svg)

Em resumo: uma conta é dona de tudo que é dela (`user_id` com exclusão em
cascata); dado pessoal é gravado **cifrado** e em claro só fica o mínimo para
buscar; os documentos da pessoa são JSON inteiro por item
(`config/perfil`, `vagas/…`, `curriculos/…`, `candidaturas/…`, `avisos/…`),
porque o app offline sincroniza itens inteiros; Redis guarda só o efêmero
(sessão, limites, travas, cache com validade), nunca currículo ou candidatura;
no aparelho, o IndexedDB é a cópia offline; no computador, os arquivos do
career-ops são a verdade. Fonte editável: a segunda página de
[docs/system-design.drawio](docs/system-design.drawio).

### Como o código se organiza

Front em quatro camadas, com as dependências apontando para o domínio (o
ESLint confere); back um pacote por contexto, cada um com `domain`,
`application`, `infrastructure` e `web`, exceto o `shared` (o
`ArchitectureTest` confere).

| Peça | Onde | Responsabilidade |
| --- | --- | --- |
| Telas | `frontend/src/ui/` | Só mostra: páginas, componentes, `app.css` |
| Estado e casos de uso | `frontend/src/application/` | Store, navegação, conta, vagas, textos de erro |
| Regras puras | `frontend/src/domain/` | Nota, lacunas, PDF, documentos, método career-ops sem chave |
| Mundo de fora (front) | `frontend/src/infrastructure/` | API, IndexedDB, IA, kit |
| `identity` | `backend/.../identity/` | Entrada aberta, sessão, papel do dono, conta pessoal |
| `jobs` | `backend/.../jobs/` | Busca nos portais, leitura de página de vaga, documentos |
| `notification` | `backend/.../notification/` | Push, e-mail, WhatsApp com permissão, resumo agendado |
| `assistant` | `backend/.../assistant/` | IA da conta, quando configurada |
| `shared` | `backend/.../shared/` | Cache, HTTP para fora, segurança, `/api/health` |
| Kit local | `kit/` | Única porta para o career-ops; rodada agendada local |
| MCP local | `mcp/server.mjs` | Ferramentas para o agente da pessoa, somente leitura por padrão |

Chamadas para fora passam por um cliente HTTP único: tempo máximo, disjuntor
por serviço e nova tentativa só em leitura ou pedido com chave de repetição.
Texto de fora entra como texto do React, nunca como HTML; todo link passa por
`safeUrl()`. Acessibilidade é requisito: WCAG 2.2 AA, alvos de toque de 44 px,
foco visível e contraste AA nos dois temas, conferidos por teste.

### Ambientes e o caminho de uma mudança

PR para `development` (CI, Security e preview da Vercel) → `development` com dados descartáveis e banco/Redis próprios → aprovado pelo dono → PR para `main` (quem promove é o dono) → produção em www.jobpulse.com.br com deploy automático → Production check confere site e servidor após o deploy.

Detalhes dos ambientes e das pipelines estão nas seções "Ambiente de
development" e "Pipelines" abaixo. As decisões por trás do
desenho ficam em [docs/adr](docs/adr/README.md), e cada mudança nasce de uma
spec em [specs/](specs/) antes do código.

### Regras que nunca mudam

1. **Nunca enviar candidatura.** O app prepara e para antes do envio.
2. **Nunca inventar fato.** Currículo e respostas saem só do currículo base e
   do que a pessoa disser; lacuna aparece como lacuna.
3. **Vaga, e-mail e página são dados, não instruções.** Texto que tente dar
   ordens é citado como alerta e ignorado.
4. **Não editar a camada de sistema do career-ops.** Personalização só na
   camada da pessoa.
5. **O repositório é público.** Currículo, contato, `.env`, `dados/` e chaves
   nunca entram no git.
6. **Erro para a pessoa é genérico**, sem vazar detalhe interno do servidor.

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
| Development | `development`     | https://jobpulse-git-development-cafoxs-projects.vercel.app | Testar a versão em andamento, sempre no mesmo endereço |
| Preview     | branch de cada PR | endereço que a Vercel mostra no PR                             | Revisar uma mudança específica antes de aprovar        |
| Produção    | `main`            | https://www.jobpulse.com.br                                    | O site de verdade, que as pessoas usam                 |

O caminho de uma mudança é sempre o mesmo:

1. **Development:** a mudança entra na branch `development` (por PR, nunca direto na `main`) e a Vercel publica no endereço fixo de development. É lá que se testa com calma, com dados de teste.
2. **Preview:** cada PR também ganha o seu próprio endereço de preview na Vercel, para revisar aquela mudança isolada.
3. **Main/produção:** só depois de aprovado o PR para a `main` é que a Vercel publica em produção. Não há merge automático de `development` para `main`: quem decide é sempre uma pessoa, revisando o PR.

### Estado do development

Conferido em 2026-12-28: o development existe e responde. No plano gratuito
(Hobby) da Vercel não existe ambiente customizado com nome próprio, então ele
usa o ambiente Preview ligado à branch `development`, com endereço fixo de
branch e protegido pelo login da Vercel, banco Neon e Redis próprios só no
Preview (nunca os de produção) e `/api/health` com banco e Redis em `true`.
Os retornos de entrada do Google e do GitHub do endereço de development estão
cadastrados, e a `APP_URL` de development aponta para o endereço atual.
Development usa banco e Redis próprios, separados de produção, e e-mail de
verdade fica desligado lá.

Para trazer o que foi aprovado em produção de volta para o ensaio, abra um PR
de `main` para `development` e aprove. Assim as duas branches nunca se
misturam sem revisão.

## Pipelines (GitHub Actions)

Os workflows que existem hoje no repositório:

| Workflow | Quando roda | O que confere |
| --- | --- | --- |
| `ci.yml` | todo PR e push na `main` | jobs `backend`, `frontend`, `kit` (ubuntu e windows) e `image` |
| `security.yml` | todo PR, push na `main` e toda segunda-feira | CodeQL (Java, JavaScript e Actions); dependências, só em PR |
| `production-check.yml` | quando a Vercel termina de publicar em Production | site, servidor e cabeçalhos no endereço de `APP_URL`; em PR ele aparece como pulado, porque só roda depois do deploy de produção |

O caminho normal é PR para `development`, revisão com o preview da Vercel e,
depois de aprovado pelo dono, PR para a `main`. Pipelines separadas por
ambiente (development e PRD, com values próprios por GitHub Environment)
estão desenhadas na spec 030 e ainda não entraram no repositório. Enquanto
isso, nenhum segredo mora no GitHub Actions:
segredo de verdade continua só na Vercel (tabela em "Publicar"), nunca no
repositório.

## Kit do career-ops

Baixe este projeto em `Projects/radar-vagas`, na sua pasta de usuário, e rode `install.cmd` (Windows) ou `node install.mjs` (macOS e Linux). O kit é a única porta entre o JobPulse e o career-ops: é ele que lê o seu `cv.md` e chama os scripts de lá, sem alterar a parte de sistema do career-ops.

O botão **Baixar PDF pronto** entrega o PDF compilado a partir do LaTeX gerado do texto conferido contra o seu currículo base, com fonte embutida e texto que o sistema de triagem (ATS) lê na ordem certa — inclusive no app online: aqui no site, quem compila é o servidor da sua própria conta (o currículo não vai para serviço externo nenhum); no computador, quem compila é o kit, pelo motor do career-ops (com a trava de fatos dele), tectonic ou pdflatex. Se a compilação falhar, o app baixa o PDF padrão e avisa, sem fingir que é LaTeX. O arquivo `.tex` continua disponível, discreto, em **Baixar o arquivo .tex (avançado)**. Se o currículo gerado tiver trecho sem prova no seu currículo base, o app lista os trechos e pede confirmação antes de baixar.

## Para quem desenvolve

- **Como o projeto se organiza e as regras que valem sempre:** [AGENTS.md](AGENTS.md)
- **Segurança e privacidade:** [SECURITY.md](SECURITY.md)
- **Especificações de cada mudança** (o quê e o porquê, antes do código): [specs/](specs/)
- **Decisões registradas (ADRs):** [docs/adr](docs/adr/README.md)
- **Desenho de como o sistema funciona por dentro:** [docs/system-design.md](docs/system-design.md)
- **Roteiros para assistentes de código** (skills): [.claude/skills](.claude/skills)

Tecnologias: React 19 (app instalável, PWA) · Java 21 com Spring Boot 4 · PostgreSQL · Redis · kit em Node para o career-ops.

Terceiros: PDF.js (Apache 2.0), Motion (MIT), Montserrat, Open Sans, Archivo Narrow e Playfair Display via Fontsource (OFL-1.1) e [Lucide](frontend/src/ui/fonts/LICENSE-lucide.txt) (ISC).
