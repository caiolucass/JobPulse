# Spec 044 — Análise legível, descrição formatada e MCP GeekHunter/InHire

Pedido do Caio (2026-12-29, com capturas): aba Análise com títulos misturando
com a descrição ("AtendeJava" colado, evidência no mesmo bloco); aba Vaga com
a descrição num bloco único sem formatação (fonte Himalayas, seções coladas,
ex. "Responsabilidades e Atribuições Desenvolvimento Desenvolver..."); e
verificar se existe MCP do GeekHunter e do InHire para conectar.

## Causas

- Análise: `AnalysisTab.jsx` renderiza `<b>Atende</b><span>Java…` inline e a
  classe `.req` não tem layout nenhum no `app.css` (só cor) — status, título e
  evidência colam.
- Vaga: `JobTab.jsx` joga `job.descricao` crua num único `<p class="descricao">`,
  classe sem regra de formatação; quebras de linha e seções da fonte se perdem.

## Requisitos

1. Requisito = bloco próprio: status como chip (Atende/Parcial/Falta, texto +
   cor, nunca só cor), título do requisito em destaque ao lado, evidência em
   linha separada, menor e secundária. Espaçamento entre itens, sem rolagem
   horizontal em 320px, claro e escuro.
2. Descrição formatada a partir do texto cru, sem inventar nem resumir:
   - seções conhecidas (Responsabilidades e Atribuições, Requisitos,
     Benefícios, Sobre…, etc., PT/EN) viram título de seção, mesmo coladas
     no meio do bloco;
   - linhas de lista (`-`, `•`, `*`, numeradas) viram bullets reais;
   - enumeração longa separada por `;` vira lista;
   - parágrafos longos quebram em blocos de poucas frases;
   - `Fonte: X` inicial vira linha de origem separada;
   - texto de fora continua texto do React (sem HTML), palavras longas quebram.
3. MCP: registrar a pesquisa (abaixo) e não conectar nada sem conta do lado
   certo. Nenhuma candidatura automática, como sempre.

## Pesquisa MCP (2026-12-29)

- **GeekHunter: existe, mas é para empresa contratante.** O DPA oficial define
  "Integração de IA (MCP)" ligando a plataforma a ChatGPT/Claude/Gemini, só
  para usuários da empresa contratante autorizados, com plano e permissões
  conferidos a cada pedido. Não é MCP de candidato nem de busca de vagas:
  https://www.geekhunter.com/pt/data-processing-agreement
- **InHire: existe, mas é para cliente recrutador.** MCP próprio conectado ao
  Claude (depois ChatGPT/Gemini Enterprise/Copilot Studio), exclusivo para
  clientes InHire, cada usuário autoriza com o próprio login e herda as
  permissões do ATS. Também não é lado candidato:
  https://www.linkedin.com/posts/recrutamentoeseleaexaeto-hrtech-ianorecrutamento-activity-7478794981474824192-fFCo
- Conclusão: o JobPulse (lado candidato) **não tem como se conectar** a esses
  MCPs — eles operam o ATS da empresa. O caminho legítimo para trazer vagas
  dessas fontes segue sendo página pública de carreiras/API pública (ex.:
  tenants públicos `<empresa>.inhire.app/vagas`), como fonte de busca, sem
  login automatizado e sem candidatar. Isso é frente própria, decisão do Caio.
- MCPs de terceiros (Unified/Tray) sobre a API do InHire também exigem conta
  da empresa e token dela; não servem ao candidato e ainda põem um
  intermediário pago no caminho.
