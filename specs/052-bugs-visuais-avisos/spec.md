# Spec 052 - Bugs visuais: avisos, toast, relógio, atalhos e cursor

## Context

- Problem: capturas do Caio em 2026-12-31 mostram item de notificação espremido, mensagem creme sobre creme no escuro, toast sobrepondo conteúdo, relógio com dígitos cortados, atalhos escuros no escuro e rastro do cursor fragmentado.
- Affected user or operator: pessoa usando o JobPulse em produção (specs 048-051), desktop e mobile, claro/escuro/alto contraste.
- Desired outcome: superfícies afetadas e equivalentes legíveis, sem sobreposição permanente, sem overflow e sem artefato de cursor, preservando a linguagem The Janeiro.
- Why now: bugs vistos em uso real logo após a promoção das specs 048-051.

## Requirements

- Item de notificação usa a largura disponível; título, texto e data não quebram palavra por palavra; ações ficam agrupadas e alcançáveis.
- Mensagens inline e toast têm contraste legível nos três temas; no escuro, destaque mais claro, nunca texto claro sobre fundo claro.
- Toast não cobre ação crítica de forma permanente; há um toast por vez e o novo substitui o anterior (comportamento preservado, sem empilhamento); fechar e Desfazer continuam acessíveis.
- Relógio do resumo mostra HH:00 completo sem corte para 0-23, desktop e 320px.
- Atalhos do topo visíveis, focáveis e com alvo de pelo menos 44px nos três temas.
- Cursor complementar sem rastro fragmentado; desligado em touch, menos movimento, reduced-motion, forced-colors e alto contraste.
- Estado vazio de avisos sem número/artefato confuso e com hierarquia clara.
- Sem overflow horizontal nas telas auditadas, PT-BR e EN.

## Acceptance criteria

- Given aviso longo, when a tela de Notificações abre, then o texto ocupa coluna larga e Apagar não fica isolado no vazio.
- Given tema escuro, when mensagem de sucesso aparece, then texto e fundo têm contraste legível.
- Given toast com Desfazer, when ele aparece sobre o currículo, then não esconde permanentemente a ação principal e pode ser fechado.
- Given hora 08:00 ou 23:00, when o relógio é exibido, then os quatro dígitos aparecem inteiros.
- Given tema escuro, when o topo é exibido, then ícones utilitários são visíveis e focáveis.
- Given mouse fino, when o ponteiro se move rápido, then não restam fragmentos rosa espalhados.
- Given qualquer tela auditada, when a largura é 320px, then não há rolagem horizontal.

## Preserved behavior

- Linguagem The Janeiro, estrela amarela de favorito, tutorial obrigatório, acesso aberto, admin/usuário comum sem lista para comum, conta lembrada só após sessão, erros genéricos, PT-BR/EN e acessibilidade.

## Out of scope

- Push, PR, merge e promoção sem aprovação do Caio pelas capturas. Mudança de comportamento de notificações, backend ou dados.

## Constraints and risks

- Security and privacy: nenhum segredo, dado pessoal ou detalhe interno em tela, teste ou captura; dados fictícios.
- Accessibility and localization: WCAG AA, foco visível, alvos de 44px, textos PT-BR/EN sem corte.
- Performance and compatibility: cursor sem animar layout; sem sleep/retry para mascarar.
- Operational limits: entrega local para aprovação; produção inalterada nesta passada.

## Required evidence

- Tests: testes geométricos/contraste novos, format:check, lint, build e suíte UI completa.
- Screenshots or preview: página inteira de cada tela/estado alterado em claro, escuro e alto contraste, desktop e mobile; recortes só complementares.
- Validation lenses: analista de requisitos, PO, UI/UX e revisão de segurança local.
- Delivery evidence: branch/commit local e confirmação de nada publicado.

## Open decisions

- Publicar em development somente após aprovação do Caio pelas capturas.

## Causas raiz (auditoria de 2026-12-31)

Causa comum: camadas históricas de `app.css` venciam a camada final da spec 048 por especificidade maior, não por ordem. A correção é uma camada final da 052 com seletores de especificidade suficiente, sem reescrever as camadas antigas.

1. Item de notificação espremido: o grid do aviso espera o contador `::before` como primeiro item, mas a regra do contador de vagas (`.cartoes > li::before`, especificidade maior) tirava o contador do fluxo só no aviso lido; o texto caía na coluna de 4rem e as ações ocupavam a coluna larga. Estado vazio herdava o mesmo contador.
2. Mensagem creme sobre creme: dentro do corte preto de preferências, a regra escopada de parágrafo impunha texto creme sobre o fundo claro da mensagem no tema claro; no escuro, tokens históricos fora da paleta e toast preto sobre fundo preto.
3. Toast sobrepondo: com Desfazer ele não fecha sozinho (decisão WCAG correta) e não havia reserva de espaço no fim da página.
4. Relógio cortado: os spans de zero à esquerda e divisor da biblioteca não tinham regra e herdavam creme sobre a pílula, enquanto o dígito era preto sobre caixa creme interna.
5. Atalhos escuros: barra histórica azul-escura vencia o header preto no tema escuro e os botões não tinham fundo próprio.
6. Cursor fragmentado: a escala trocava instantaneamente (sem transição) e o anel escalava junto; com menos movimento o elemento ainda existia invisível.
7. Overflow no detalhe: stepper sem `minmax(0, 1fr)`, abas sem quebra, padding do artigo espremendo em 320px com texto grande, mascarados por `overflow-x: clip` do body.
