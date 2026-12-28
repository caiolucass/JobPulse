# System design do JobPulse

Mapa da arquitetura como ela é hoje, para quem chega ao projeto entender o todo
sem ler o código inteiro. As regras que valem acima de qualquer mudança estão em
[`AGENTS.md`](../AGENTS.md) e em [`specs/constitution.md`](../specs/constitution.md);
este documento descreve, não manda. Quando algo aqui divergir do código, o código
vence e este arquivo deve ser corrigido no mesmo PR.

> Estado em 2026-12-24, na branch local `feat/agentes-avaliacao` (passada dos
> agentes, spec 024, ainda sem PR; capturas para aprovação do dono). O estado
> do ambiente `development` na Vercel não foi verificado nesta passada e
> segue pendente de conferência — não afirmar sem verificar. A versão visual está no FigJam:
> [JobPulse — System design](https://www.figma.com/board/xFh3De2Lafkuz7EZTD5GHQ)
> (arquitetura, contextos e camadas, fluxos de entrar, buscar vagas, da vaga
> ao currículo e avisos, telas e navegação, decisões e gaps). Os diagramas
> abaixo usam Mermaid, que o GitHub desenha sozinho; quando o quadro e este
> documento divergirem, o código vence e os dois devem ser corrigidos.

## O que o sistema faz

Reúne vagas, mostra o quanto cada uma combina com o currículo da pessoa, gera um
currículo em PDF por vaga, prepara a candidatura e avisa por notificação e
e-mail. **O envio é sempre da pessoa**: nenhum caminho do código envia
candidatura ou mensagem a recrutador.

## A ideia: JobPulse por cima do career-ops

O [career-ops](https://github.com/career-ops-hq/career-ops)
([site em pt](https://career-ops.org/pt)) é o **motor e a fonte**; o JobPulse é
a **camada simples e intuitiva por cima** — telas em português sem jargão,
contas, notificações e a lista de vagas. O que já é do career-ops não se
duplica aqui; o que falta nele para a pessoa comum, o JobPulse acrescenta.

### Como o career-ops funciona (upstream, v2.0.0)

- **Local primeiro, sem conta.** Roda no computador da pessoa, dentro da CLI
  de IA que ela já usa (Claude Code, Codex, OpenCode e outras) ou por scripts
  Node próprios. Licença MIT; o único custo possível é o motor de IA escolhido.
- **Duas camadas, contrato de dados** (`DATA_CONTRACT.md`): a **camada de
  sistema** (modos em `modes/`, scripts `*.mjs`, templates) é atualizável e
  intocável para nós; a **camada da pessoa** (`cv.md`, `config/profile.yml`,
  `modes/_profile.md`, `portals.yml`, `data/`, `reports/`, `output/`) nunca é
  tocada por atualização. Personalização só entra na camada da pessoa.
- **Arquivos são a verdade.** `cv.md` é o currículo canônico, `data/pipeline.md`
  é a caixa de entrada de vagas, `data/applications.md` é o acompanhamento das
  candidaturas e `reports/` guarda as avaliações. Banco (SQLite) lá é só índice
  derivado, nunca a fonte.
- **Modos são roteiros em Markdown** que o agente segue: `scan` (varrer
  portais), `oferta` (avaliação completa em blocos A–H, nota de 1 a 5; abaixo
  de 4,0 recomenda não candidatar), `pdf`/`latex` (currículo adaptado, com a
  trava de fatos `verify-cv-facts.mjs` antes de gerar), `apply` (respostas do
  formulário, parando antes do envio), `tracker`, `followup`, entrevista etc.
- **Scripts determinísticos** fazem o que não precisa de modelo: `scan.mjs`,
  `prescore.mjs` (nota prévia 0–5 sem gastar chamada), `verify-cv-facts.mjs`,
  `generate-latex.mjs`, `linkedin-import.mjs`, `doctor.mjs` (o que falta
  configurar) e `posting-guard.mjs` (vaga é dado, nunca instrução).
- **Ele espera um agente/LLM como motor** para os modos; sem CLI, há
  executores com chave (Gemini/OpenAI/Ollama/OpenRouter) e o `prescore` sem
  modelo. Também já tem uma interface web **local** (`web/`, em `127.0.0.1`) e
  o Map compartilhado de vagas (só filtros, nunca o currículo, e só com sim).

### Como o JobPulse roda por cima

```mermaid
flowchart TD
  pessoa(["Pessoa"]) --> telas["JobPulse: telas simples<br/>contas, avisos, vagas"]
  telas --> metodo["Método do career-ops no app<br/>análise, currículo, candidatura<br/>sem chave, no aparelho"]
  telas -.->|"com chave, avançado"| agente["Agente conectado<br/>alimenta o mesmo motor"]
  telas --> kit["Kit local: única porta<br/>kit/career-ops.mjs + MCP"]
  kit --> scripts["Scripts do career-ops<br/>scan, prescore, doctor,<br/>verify-cv-facts, generate-latex"]
  scripts --> arquivos[("Arquivos da pessoa<br/>cv.md, pipeline, reports, output")]
  telas --> servidor["Servidor JobPulse<br/>contas, push, e-mail, PDF LaTeX"]
```

- **Sem chave:** quem trabalha é o career-ops. No aparelho, o método dele
  embutido (`frontend/src/domain/offline/`) analisa requisito a requisito,
  reorganiza só fatos existentes e prepara a candidatura. No computador, o
  mesmo botão usa os scripts reais pelo kit: nota do `prescore`, currículo
  salvo e conferido lá, saúde pelo `doctor`.
- **Com chave:** o agente conectado alimenta o mesmo motor — mesmos botões,
  mesmas travas de fato e de envio; a chave só troca quem escreve o texto.
- **No site (Vercel):** o app não alcança os arquivos do computador. Funciona
  o método com o currículo da conta e o PDF compilado do LaTeX no servidor;
  varrer portais, sincronizar e salvar no career-ops só rodam no computador, e
  a tela diz isso em linguagem simples.
- **Nunca** editamos a camada de sistema dele, nunca inventamos fato, nunca
  enviamos candidatura: a pessoa aprova e clica.

## Visão geral

```mermaid
flowchart LR
  pessoa(["Pessoa"]) --> app["App no navegador<br/>React (PWA)"]
  app -->|"/api/*"| back["Servidor<br/>Java + Spring Boot"]
  back --> pg[("PostgreSQL<br/>contas e documentos cifrados")]
  back --> redis[("Redis<br/>sessão, limites, travas, cache")]
  back --> gupy["Gupy<br/>(portal público)"]
  back --> jobicy["Jobicy<br/>(servidor MCP oficial)"]
  back --> himalayas["Himalayas<br/>(API oficial)"]
  back --> ats["ATS das empresas<br/>Greenhouse, Lever, Ashby"]
  back --> push["Web Push<br/>(navegador da pessoa)"]
  back --> resend["Resend<br/>(e-mail)"]
  back -.->|"opcional"| ia["IA da conta<br/>(formato Anthropic ou OpenAI)"]
  app -.->|"opcional, com a chave da pessoa"| ia2["IA escolhida pela pessoa"]
  agente(["Agente no computador<br/>(Claude Code e afins)"]) --> mcp["Servidor MCP local<br/>mcp/server.mjs"]
  mcp --> kit["Kit Node<br/>kit/career-ops.mjs"]
  kit --> co[("career-ops local<br/>cv.md, pipeline, vagas")]
  app -.->|"versão Claude, no computador"| kit
```

Produção: https://www.jobpulse.com.br (jobpulse.com.br redireciona para o `www`; domínio próprio registrado no Registro.br e apontado para a Vercel em 2026-12-28; o endereço antigo jobpulse-caio.vercel.app foi removido).

Na Vercel, front e back são dois serviços do mesmo projeto: `/api/*` vai para o
servidor (contêiner) e o resto para o site estático (`vercel.json`). Em servidor
próprio, `deploy/` põe o Nginx na frente de várias cópias do servidor. O
servidor não guarda estado: sessão, limites, travas e cache ficam no Redis, então
dá para subir quantas cópias precisar.

## As peças

### Front (`frontend/src/`)

Quatro camadas, com as dependências apontando para o domínio (o ESLint confere):

```mermaid
flowchart TD
  ui["ui/ — só mostra<br/>páginas, componentes, app.css"] --> application["application/ — estado e casos de uso<br/>store, navegação, conta, vagas"]
  application --> domain["domain/ — funções puras<br/>nota, lacunas, PDF, documentos"]
  application --> infra["infrastructure/ — mundo de fora<br/>API, IndexedDB, IA, kit"]
  infra --> domain
```

- Funciona sem internet: os dados ficam no aparelho (IndexedDB) e são enviados
  quando a conexão volta (write-behind em `accountDatabase.js`).
- A nota da vaga, o que falta e o rascunho da candidatura são calculados no
  próprio aparelho, por regras, sem IA e sem custo. A IA é opcional e, quando
  falha ou não está ligada, o app entrega a própria versão e diz o motivo.
- Texto de fora entra como texto do React, nunca como HTML; todo link passa por
  `safeUrl()`. Acessibilidade é requisito: WCAG 2.2 AA, alvos de toque de 44 px,
  foco visível, contraste AA nos dois temas, conferidos por teste.

### Back (`backend/src/main/java/br/com/radar/`)

Um pacote por contexto, cada um com `domain`, `application`, `infrastructure` e
`web`; o comum fica em `shared`. O `ArchitectureTest` confere as dependências.

| Contexto | Responsabilidade |
|---|---|
| `identity` | Entrada (Google, GitHub, conta pessoal e LinkedIn), sessão, quem pode entrar, conta |
| `jobs` | Busca nos portais, leitura de página de vaga, documentos da pessoa |
| `notification` | Web Push, e-mail (Resend), WhatsApp com permissão (API oficial), resumo agendado |
| `assistant` | IA da conta, quando configurada |
| `shared` | Cache, HTTP para fora, segurança, saúde (`/api/health`) |

- Rota nova exige login por padrão; o controlador recebe o `CurrentUser` e usa
  só o id dele em toda consulta.
- Dado pessoal é gravado cifrado (`Encryptor`) e nunca vai para log.
- Erro esperado é `ApiException` com um código; o texto que a pessoa lê fica em
  `frontend/src/application/errors.js`, genérico, sem detalhe interno.
- Chamadas para fora passam pelo `JsonHttpClient`: tempo máximo, disjuntor por
  serviço e nova tentativa só em leitura ou pedido com chave de repetição.
- Um portal, canal ou conta com erro não para os outros.

### Kit local e MCP (`kit/`, `mcp/`)

O career-ops, no computador da pessoa, é a fonte da verdade das vagas e do
currículo. `kit/career-ops.mjs` é a única porta para ele; todo acesso novo entra
ali. `mcp/server.mjs` expõe as ferramentas `radar-vagas` para o app e para
qualquer agente compatível com MCP no computador da pessoa (integração
reversa): somente leitura por padrão (`JOBPULSE_MCP_ESCOPO=leitura` —
buscar, listar, pontuar, analisar, montar currículo e preparar
candidatura sem gravar nem enviar); ler o currículo inteiro, gravar e
chamar a IA do kit exigem escopo liberado na configuração da pessoa ou
aprovação dela na hora, pela elicitação do MCP. MCP remoto para agente
só na nuvem exige autenticação forte própria e ainda não existe: desenho
e limite em `docs/conectar-assistente.md`. `kit/daily-scan.mjs`
é a rodada agendada local: varrer, pontuar, notificar.

### Dados

- PostgreSQL guarda contas, quem pode entrar, inscrições de push e os documentos
  da pessoa (cifrados). Mudança no banco é um arquivo novo em `db/migration`.
- Redis guarda sessão, limites, travas e cache. Todo cache do servidor passa
  pelo `CacheStore`: cifrado, com validade, e fora do ar não derruba a leitura.
  Currículos, candidaturas e vagas não vão para o cache do servidor.
- No aparelho, IndexedDB guarda a cópia local que permite usar sem internet.

## Fluxos principais

### Entrar

```mermaid
sequenceDiagram
  actor P as Pessoa
  participant App
  participant Back as Servidor
  participant IdP as Google, GitHub ou LinkedIn
  P->>App: toca em Entrar
  App->>Back: /api/login/*
  Back->>IdP: pede a confirmação de quem é
  IdP-->>Back: volta com a identidade
  Back->>Back: o e-mail está liberado?
  alt liberado
    Back-->>App: sessão criada; primeiro acesso cai em Currículo, retorno em Vagas
  else não liberado
    Back-->>App: aviso genérico, sem dizer como liberar
  end
  Note over P,Back: Conta pessoal: cadastro com código de 6 dígitos no e-mail;<br/>confirmado sem liberação vira pedido de acesso ao administrador,<br/>que avisa por e-mail ao aprovar. Home com hero e cartão<br/>dividido em Entrar | Criar conta (Google, pessoal, GitHub).
```

### Buscar vagas novas

```mermaid
sequenceDiagram
  actor P as Pessoa
  participant App
  participant Back as Servidor
  participant Portais as Gupy, Jobicy, Himalayas e ATS
  P->>App: Buscar novas (ou a rodada agendada)
  App->>Back: POST /api/jobs/discover
  Back->>Portais: procura pelos cargos do perfil
  Portais-->>Back: vagas encontradas
  Back-->>App: vagas novas, sem repetir as que já existem
  App->>App: pontua cada uma contra o currículo, no aparelho
  App-->>P: lista ordenada por quem mais combina
```

Um portal fora do ar não derruba a busca: o outro continua e a falha aparece
para a pessoa, com a causa.

### Da vaga ao currículo

A pessoa abre a vaga, vê o que já tem, o que dá para destacar e o que falta
(mesma regra do `jd-skill-gap` do career-ops), e gera o PDF só com fatos do
currículo base. O que falta aparece como lacuna, nunca como experiência. A
candidatura é preparada e para antes do Enviar: quem clica é a pessoa.

### Avisos

A rodada agendada (`/api/cron` em dias úteis, pelo `vercel.json`; ou o
`daily-scan` local) parte das preferências de tipos/horário de cada pessoa:
quem escolheu entra mesmo sem canal ligado, e o resumo cai na aba
Notificações. E-mail (Resend), Web Push e WhatsApp são só entrega. O WhatsApp usa a API oficial da plataforma WhatsApp Business, só para quem deu permissão explícita e confirmou o número com código, com modelos aprovados e revogação na aba Notificações ou respondendo PARAR (webhook com assinatura conferida); sem a configuração do provedor no ambiente, o canal fica desligado. Tipo desligado não avança
o cursor do canal e falha parcial de canal não duplica a central na nova
tentativa. A notificação externa leva só cargo, empresa, nota e link — nunca
o currículo.

## Navegação

Cinco telas, em endereços com `#` (sem recarregar a página):

```mermaid
flowchart LR
  vagas["#vagas<br/>lista + detalhe"] --> vaga["#vaga-&lt;id&gt;<br/>uma vaga, em abas"]
  vagas --> curriculo["#curriculo<br/>currículo base"]
  vagas --> notificacoes["#notificacoes<br/>histórico + preferências de aviso"]
  vagas --> ajustes["#ajustes<br/>conta, IA, dados"]
  vagas --> guia["#guia<br/>guia rápido, público sem login"]
  entrada["#login-* / #saida-*"] --> vagas
```

- No celular, as cinco telas viram a barra de abas embaixo; no computador, o
  menu lateral, com lista e detalhe lado a lado. Sem login, `#guia` abre o
  guia público, sem menu do app nem caminho para telas internas.
- Quem usa teclado ou leitor de tela cai no título da tela ao trocar de página,
  e volta ao cartão da vaga ao fechar o detalhe no celular
  (`useFocusOnNavigation` em `App.jsx`).
- Endereço desconhecido cai em `#vagas` com um aviso curto ("Esse endereço
  não existe. Mostramos suas vagas."), anunciado para leitor de tela. A aba
  aberta dentro da vaga e a seção dos Ajustes não estão no endereço:
  recarregar volta ao começo da tela.

## Gaps, melhorias e falhas encontrados

Levantados na leitura do código em 2026-12-22. O que era claro e seguro entrou
neste mesmo PR; o resto é proposta para o backlog, para o dono decidir.

### Corrigido neste PR

1. **A marca não levava a lugar nenhum.** "JobPulse" no topo era só texto; a
   convenção de qualquer app é a marca voltar para a tela principal. Agora é um
   link para `#vagas`, com nome acessível ("JobPulse — voltar para as vagas") e
   alvo de toque de 44 px. Para isso, os estilos de aba do menu foram
   restringidos a `.barra nav a`, para a marca não herdar o visual de aba.
2. **Jargão na importação de dados.** Ajustes → Seus dados pedia "o
   `pipeline.md` do career-ops ou o JSON do kit". Quem não programa não sabe o
   que é JSON nem pipeline. Virou "um arquivo de vagas do career-ops".
3. **Endereço desconhecido em silêncio.** Quem colava um link errado caía em
   `#vagas` sem saber. Agora aparece o aviso curto acima, sem bloquear
   ninguém, e "login" virou "entrada" na tela de saída e no aviso de cookies.

### Propostas para o backlog (decisão do dono)

1. **Endereço guarda onde a pessoa está.** Incluir a aba da vaga e a seção dos
   Ajustes no `#`, para recarregar, voltar e compartilhar link caírem no mesmo
   lugar. Mexe em `navigation.js` e nos testes de foco; vale uma spec curta.
2. ~~"Possível match" é jargão em inglês.~~ Corrigido na spec 024: virou
   "Nova vaga que combina com você" (+ EN).
3. **`app.css` em camadas, com 4.316 linhas** após a spec 024. Funciona e os
   testes de acessibilidade protegem, mas achar uma regra já custa e as
   camadas se sobrescrevem. Separar por área (barra, cartões, formulários,
   temas) sem mudar nenhum valor é refactor seguro, porém grande para
   revisão; melhor em PR próprio, com capturas lado a lado. Débito
   priorizado em `docs/avaliacao-agentes.md`.
4. **`technologies.json` duplicado no front e no back.** Hoje um teste garante
   que os dois são iguais, o que resolve. Se um dia incomodar, gerar um a partir
   do outro no build elimina a duplicação — mas adiciona passo de build.
5. ~~Descoberta para quem chega.~~ Corrigido na spec 024: pós-login de
   primeiro acesso cai em `#curriculo` (com tutorial), retorno cai em
   `#vagas`; Primeiros passos só fecha com currículo e cargos.

### Duplicações com o career-ops e caminho para parar de duplicar

Levantado em 2026-12-23 contra o upstream v2.0.0. Nada aqui foi removido de
uma vez: cada item é proposta para o backlog, na ordem de ganho.

1. **Nota da vaga.** O app pontua por regras próprias (`domain/matching`) e o
   career-ops tem `prescore` (sem modelo) e a avaliação A–H (com modelo). Já
   usamos o `prescore` no computador; falta alinhar a nota do app à rubrica
   dele para os dois números não contarem histórias diferentes.
2. **Currículo e PDF.** Geramos LaTeX e PDF próprios; ele tem `modes/pdf`,
   `modes/latex`, templates e `verify-ats`. No computador já compilamos pelo
   motor dele; no site compilamos o nosso `.tex` no servidor. Alinhar o
   template ao dele reduz manutenção dupla.
3. **Acompanhamento.** O app guarda vagas e estados na conta; ele guarda
   `data/applications.md` e `data/pipeline.md`. Hoje sincronizamos a caixa de
   entrada; falta espelhar o acompanhamento nos dois sentidos sem criar uma
   segunda verdade.
4. **Busca de vagas.** O servidor busca Gupy, Jobicy, Himalayas e ATS curados; ele varre dezenas de
   portais e o Map. No computador a varredura já é dele; no site, avaliar
   consumir o Map (com o sim da pessoa) em vez de manter busca própria.
5. **Saúde e configuração.** O kit tinha diagnóstico próprio; agora a
   ferramenta `status` também pergunta ao `doctor.mjs` dele o que falta.
6. **Interface web local dele.** O upstream ganhou `web/` local. O JobPulse
   continua sendo a camada simples (contas, celular, avisos, português sem
   jargão); não vale copiar telas dele, e sim ligar os dois pelos arquivos.
7. **Guardas.** Ele tem `posting-guard` e guarda de privacidade; nós temos
   guardrails próprios. Rodar o `posting-guard` no kit antes de pontuar é o
   próximo passo natural.

### O que já está bom (não mexer sem motivo)

- Erros genéricos para quem está de fora, sem vazar variável, provedor ou
  caminho de liberação de acesso.
- Foco gerenciado na troca de tela, título da aba por tela, link "Pular para o
  conteúdo", contagem de avisos não lidos anunciada para leitor de tela.
- Falha de um portal/canal não derruba os outros, e a causa aparece para a
  pessoa (constituição, item 5).
- Arquitetura em camadas conferida por teste dos dois lados, não só por
  convenção.
