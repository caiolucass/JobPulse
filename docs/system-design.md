# System design do JobPulse

Mapa da arquitetura como ela é hoje, para quem chega ao projeto entender o todo
sem ler o código inteiro. As regras que valem acima de qualquer mudança estão em
[`AGENTS.md`](../AGENTS.md) e em [`specs/constitution.md`](../specs/constitution.md);
este documento descreve, não manda. Quando algo aqui divergir do código, o código
vence e este arquivo deve ser corrigido no mesmo PR.

> Estado em 2026-12-22, a partir da `main`. A versão visual está no FigJam:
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

## Visão geral

```mermaid
flowchart LR
  pessoa(["Pessoa"]) --> app["App no navegador<br/>React (PWA)"]
  app -->|"/api/*"| back["Servidor<br/>Java + Spring Boot"]
  back --> pg[("PostgreSQL<br/>contas e documentos cifrados")]
  back --> redis[("Redis<br/>sessão, limites, travas, cache")]
  back --> gupy["Gupy<br/>(portal público)"]
  back --> jobicy["Jobicy<br/>(servidor MCP oficial)"]
  back --> push["Web Push<br/>(navegador da pessoa)"]
  back --> resend["Resend<br/>(e-mail)"]
  back -.->|"opcional"| ia["IA da conta<br/>(formato Anthropic ou OpenAI)"]
  app -.->|"opcional, com a chave da pessoa"| ia2["IA escolhida pela pessoa"]
  agente(["Agente no computador<br/>(Claude Code e afins)"]) --> mcp["Servidor MCP local<br/>mcp/server.mjs"]
  mcp --> kit["Kit Node<br/>kit/career-ops.mjs"]
  kit --> co[("career-ops local<br/>cv.md, pipeline, vagas")]
  app -.->|"versão Claude, no computador"| kit
```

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
| `identity` | Login (Google e LinkedIn), sessão, quem pode entrar, conta |
| `jobs` | Busca nos portais, leitura de página de vaga, documentos da pessoa |
| `notification` | Web Push, e-mail (Resend), resumo agendado |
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
ali. `mcp/server.mjs` expõe as ferramentas `radar-vagas` (buscar, listar,
adicionar, ler currículo, salvar currículo, importar alerta do LinkedIn, entre
outras) para o app e para qualquer agente compatível com MCP. `kit/daily-scan.mjs`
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
  participant IdP as Google ou LinkedIn
  P->>App: toca em Entrar
  App->>Back: /api/login/*
  Back->>IdP: pede a confirmação de quem é
  IdP-->>Back: volta com a identidade
  Back->>Back: o e-mail está liberado?
  alt liberado
    Back-->>App: sessão criada, cai em Ajustes
  else não liberado
    Back-->>App: aviso genérico, sem dizer como liberar
  end
```

### Buscar vagas novas

```mermaid
sequenceDiagram
  actor P as Pessoa
  participant App
  participant Back as Servidor
  participant Portais as Gupy e Jobicy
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
`daily-scan` local) procura vagas que combinam e avisa por Web Push e/ou e-mail
(Resend). A notificação externa leva só cargo, empresa, nota e link — nunca o
currículo.

## Navegação

Quatro telas, em endereços com `#` (sem recarregar a página):

```mermaid
flowchart LR
  vagas["#vagas<br/>lista + detalhe"] --> vaga["#vaga-&lt;id&gt;<br/>uma vaga, em abas"]
  vagas --> curriculo["#curriculo<br/>currículo base"]
  vagas --> avisos["#avisos"]
  vagas --> ajustes["#ajustes<br/>conta, avisos, IA, dados"]
  entrada["#login-* / #saida-*"] --> vagas
```

- No celular, as quatro telas viram a barra de abas embaixo; no computador, o
  menu lateral, com lista e detalhe lado a lado.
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
2. **"Possível match" é jargão em inglês.** Nos avisos, "Nova vaga que combina
   com você" diz o mesmo em português simples. Ficou de fora deste PR porque a
   frente de notificações está mexendo nesses arquivos em paralelo.
3. **`app.css` com mais de 1.800 linhas.** Funciona e os testes de
   acessibilidade protegem, mas achar uma regra já custa. Separar por área
   (barra, cartões, formulários, temas) sem mudar nenhum valor é refactor
   seguro, porém grande para revisão; melhor em PR próprio.
4. **`technologies.json` duplicado no front e no back.** Hoje um teste garante
   que os dois são iguais, o que resolve. Se um dia incomodar, gerar um a partir
   do outro no build elimina a duplicação — mas adiciona passo de build.
5. **Descoberta para quem chega.** A tela de entrada explica o app, mas quem
   entra pela primeira vez cai em Ajustes (depois do login) e não nas vagas com
   os Primeiros passos. Vale testar cair em `#vagas` com o guia visível, que é
   onde a pessoa entende o valor do app.

### O que já está bom (não mexer sem motivo)

- Erros genéricos para quem está de fora, sem vazar variável, provedor ou
  caminho de liberação de acesso.
- Foco gerenciado na troca de tela, título da aba por tela, link "Pular para o
  conteúdo", contagem de avisos não lidos anunciada para leitor de tela.
- Falha de um portal/canal não derruba os outros, e a causa aparece para a
  pessoa (constituição, item 5).
- Arquitetura em camadas conferida por teste dos dois lados, não só por
  convenção.
