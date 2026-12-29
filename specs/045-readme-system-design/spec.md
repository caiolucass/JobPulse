# Spec 045 — README com o desenho do system design

Pedido do dono em 2026-12-29: atualizar o README colocando o desenho de todo
o system design.

## Problema

O README só linkava `docs/system-design.md`; quem abre o repositório não vê
a arquitetura sem sair da página. Além disso, trechos ficaram velhos:
badges apontando para pipelines que não existem no repositório
(`pipeline-prd.yml`/`pipeline-development.yml`), endereço antigo de
development (`radar-vagas-git-development-...`) e a seção "Em andamento"
da spec 024, já publicada.

## O que entra

- Seção **System design** no README, logo depois da apresentação, com
  diagramas Mermaid (o GitHub desenha sozinho):
  1. visão geral — aparelho, Vercel (front + back), PostgreSQL, Redis,
     fontes de vagas, canais de aviso, IA opcional, kit local, MCP e
     career-ops;
  2. fluxo da vaga ao envio (buscar → pontuar → analisar → currículo →
     preparar → pessoa envia);
  3. camadas do front e contextos do back, em tabela;
  4. ambientes e caminho de uma mudança (development → preview → main).
- Regras que nunca mudam, resumidas na seção.
- Correções de fatos velhos encontrados na mesma passada: badges reais
  (`ci.yml`, `security.yml`), endereço atual de development, tutorial
  obrigatório por ação no "Como usar", remoção da seção velha da
  spec 024, estado real do development e seção Pipelines com os
  workflows que existem hoje (sem detalhe interno no repo público).
- `docs/system-design.md` continua sendo o detalhe; o README resume e
  linka. Divergiu do código, o código vence.

## Fora de escopo

- Nenhuma mudança de código ou comportamento.
- Não publicar sem aprovação do dono pelas capturas/renderização; PR só
  para `development`, promoção para `main` é do dono.

## Adendo 2026-12-29 — desenho completo animado (draw.io)

Pedido do dono na sequência: desenho completo de alto nível, com animações e
bem detalhado, do system design **e da modelagem de dados**, usando draw.io
(ou Notion). Entrega local, sem push/PR, aguardando aprovação pelas imagens:

- `docs/system-design.drawio` — fonte editável, 2 páginas (system design e
  modelagem de dados), setas com animação de fluxo do draw.io.
- `docs/system-design.svg` e `docs/modelagem-dados.svg` — versão animada que
  o README mostra (bolinhas de fluxo, pulso, estrela amarela; respeita
  `prefers-reduced-motion`; texto alternativo completo).
- PNGs parados gerados localmente não sobem pelo conector (binário); o README mostra o SVG animado.
- README: os Mermaids da visão geral, do fluxo e dos ambientes saíram (o
  desenho completo cobre os três); tabela de camadas/contextos e regras
  ficaram. Modelagem conferida nas migrações V1–V9 reais.
- Notion não usado: o README não pode depender de serviço externo; draw.io
  versionado no repo é a fonte.

## Adendo 2026-12-29 (2) — MCP oficial do draw.io, shapes nativos

Pedido do dono: procurar um MCP que faça o desenho no estilo de diagrama de
arquitetura (atores/canais, nuvem, serviços externos, fluxo numerado) e
usá-lo. Avaliação: o MCP oficial do draw.io (`https://mcp.draw.io/mcp`, sem
conta/chave) é o recomendado; o AWS Diagram MCP foi descontinuado e o DrawX
exige chave/plano pago sem vantagem. Uso real nesta entrega:
`get_drawio_reference`, `search_shapes` e `create_diagram` para as duas
páginas.

- `docs/system-design.drawio` refeito pelo MCP: 2 páginas nativas editáveis
  (system design e modelagem de dados), sem imagem embutida, setas com
  `flowAnimation=1` (animadas no editor do draw.io).
- No README do GitHub quem anima continua sendo o SVG animado
  (`system-design.svg` / `modelagem-dados.svg`); PNG é a versão parada.
- Ressalva: no MCP remoto o XML do desenho vai para o servidor do draw.io —
  só usar com arquitetura pública, sem segredo nem dado pessoal.
- Arquivo intermediário `docs/system-design-mcp.drawio` removido; a fonte é
  uma só. Entrega local, sem push/PR, aguardando aprovação pelas imagens.


## Adendo 2026-12-29 (3) — simplificação radical, sem ícones reais

Pedido do dono: desenho embolado e confuso; simplificar radicalmente, sem
ícones reais. Entrega local, sem push/PR, aguardando aprovação pelas imagens:

- System design: 6 passos em uma linha só (pessoa → app → API Java → busca e
  análise → salva e avisa → pessoa envia) e 4 caixas de apoio sem setas.
- Modelagem: 5 passos em uma linha só (conta → documentos → vagas e
  currículos → avisos → pessoa envia) e 4 caixas de apoio sem setas.
- Só pictogramas genéricos desenhados à mão (pessoa, celular, servidor, lupa,
  sino, estrela amarela); nenhum logo de produto.
- SVG animado (setas), PNG parado e draw.io nativo de 2 páginas refeitos no
  mesmo desenho simples; README atualizado para "desenho simples".

## Adendo 2026-12-29 (4) — ícones reais no desenho simples

Pedido do dono: manter o desenho simples, mas com os ícones reais das
ferramentas utilizadas. Entrega local, sem push/PR, aguardando aprovação:

- Logos reais embutidos no SVG/PNG e como imagens no draw.io: PWA, React,
  Vite, Java (OpenJDK), Spring Boot, Resend, LaTeX, Google, GitHub, Vercel,
  GitHub Actions, PostgreSQL, Redis, Neon, Upstash, JSON, WhatsApp e Node.js
  (fonte: Simple Icons, CC0; marcas pertencem aos respectivos donos).
- Fluxo continua simples: 6 passos no system design, 5 na modelagem, apoio
  sem setas cruzando; estrela amarela de favorito mantida.
