# Validation - Spec 052

## Acceptance criteria

- Aviso lido e não lido longos ocupam a largura toda em 1440/700/320px; estado vazio sem contador.
- Mensagem de notificações com contraste >= 4,5:1 nos temas claro, escuro e contraste.
- Toast com Desfazer reserva respiro no fim da página, cabe em 320px e não cobre o aviso de cookies.
- Relógio do resumo mostra 08:00 inteiro, zero e divisor na mesma cor do dígito, em 320px com texto grande.
- Atalhos do topo creme sobre preto, alvo >= 44px; botões do cabeçalho de avisos legíveis no claro; abas da entrada intactas.
- Cursor é um elemento só, escala interpolada, ausente com reduced-motion.
- Detalhe da vaga sem overflow em 320px com texto grande.

## Tests executed

- `npm run format:check`: verde.
- `npm run lint`: verde.
- `npm run build`: verde.
- `npm run test:ui`: 166/166 verdes (inclui 9 testes novos em `frontend/tests/bugs-visuais.spec.js`).
- Backend/kit não afetados (só CSS, gate do cursor e testes de front).

## Evidence

- Capturas do Caio de 2026-12-31 (7 recortes).
- 38 capturas novas de página inteira em `~/workspace/jobpulse-bugs-capturas/`: notificações, avisos vazios, detalhe com toast, ajustes, currículo e entrada em claro/escuro/alto contraste, desktop e mobile; detalhe 320px texto grande; notificações EN. Conferidas visualmente; defeitos vistos nelas (botão de perigo invisível no claro, botão desativado, toast sobre cookies, etapas ovais, rodapé cortado) foram corrigidos e recapturados.

## Validation lenses

- Requirements analyst: não aprovou na primeira leitura (botões creme sobre creme no claro, abas da entrada, toast); achados corrigidos e cobertos por teste novo.
- Product owner: pronto com ressalvas; decisões para o Caio listadas abaixo.
- UI and UX: 6,5/10 na primeira leitura; itens bloqueantes corrigidos (botões no claro, tablist escopado, etapas legíveis, respiro do toast, alto contraste dos atalhos).
- Security review: aprovado com ressalvas baixas; nenhum script de capturas no commit e fixture com texto fictício genérico.

## Findings

- Fixed: item espremido, estado vazio, mensagem/toast, relógio, atalhos, cursor, overflow do detalhe e equivalentes encontrados na varredura e nas lentes.
- Accepted tradeoff: um toast por vez (novo substitui o anterior); respiro de 10rem no fim da página enquanto o toast está aberto; numeração 01/02 também nos avisos lidos; etapas em 3+2 no mobile estreito.
- Remaining debt: camada final acumula regras corretivas sobre camadas históricas (mecanismo que causou os bugs); gate do cursor avalia mídia só na montagem; relógio testado em 08:00 (23:00 usa o mesmo caminho de dígitos).

## Decisions and deviations

- Correção aprovada pelo Caio pelas capturas em 2026-12-31; publicação somente em development via PR, sem merge nem promoção.

## Approval and Deploy

- Approval received: sim, em 2026-12-31 10:47 (-03): “Aprovado, publica e abre o PR para development”.
- Branch and head: fix/bugs-visuais-avisos-cursor sobre development 9b30088.
- Pull request or release: PR para development aberto nesta publicação; número e checks registrados no relatório de entrega.
- Checks: locais verdes (format, lint, build, suíte UI 166/166).
- Preview: gerado pelo PR na Vercel; estado registrado no relatório de entrega.
- Production: main 1697a3f inalterada.
- Remaining user decision: mergear o PR em development e, depois, promover para produção; numeração nos lidos, respiro do toast e etapas 3+2 aprovados junto com as capturas.
