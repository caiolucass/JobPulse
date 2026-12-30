# Spec 051 — teste do overlay logado estável

Pedido do Caio (2026-12-30): "Endurece o teste instável do overlay",
no contexto do PR #114 (`development` → `main`) sem conflito, mas
`unstable` pelo check frontend.

## Contexto

- **Problema:** o teste "spec 048 correção: overlay logado sem
  sobreposição, badge afastado e links vivos"
  (`frontend/tests/design-thejaneiro.spec.js`) falha de forma
  intermitente com timeout esperando o diálogo "Menu principal"
  depois de clicar em "Abrir menu". Falhou no CI do PR #114 (head
  `81fe2bd`) e localmente na suíte cheia (156/157); isolado passou
  uma vez e falhou outra na mesma árvore (spec 050).
- **Pessoa afetada:** quem promove `development` para PRD (Caio) —
  check vermelho intermitente não distingue defeito de ruído.
- **Resultado desejado:** causa raiz identificada com evidência e
  teste determinístico, sem mascarar defeito de produto, sem sleep
  arbitrário, sem retry global e sem remover assertion.
- **Por que agora:** o PR #114 está pronto para a decisão de merge
  do Caio; o ruído é o que falta separar de defeito real.

## Hipótese inicial (a provar ou derrubar)

O botão "Abrir menu" existe em duas telas: na entrada/verificação
de sessão (`EntryLayout`, itens públicos Entrar/Guia/Instalar) e na
tela principal logada (`Navigation`, itens do app). O teste clica
logo após `page.goto('/#vagas')`, sem esperar a sessão confirmar.
Se o clique cair na tela de verificação, o overlay abre ali e
desmonta quando a sessão confirma e o `App` troca para
`MainScreen` — o diálogo some e o `expect(menu).toBeVisible()`
estoura o timeout. A corrida depende da velocidade de
`/api/me` + documentos, por isso intermitente e mais provável sob
carga (suíte cheia, CI).

## Requisitos

1. Reproduzir a instabilidade com repetições controladas antes de
   corrigir, registrando quantas falham e com qual erro.
2. Provar a causa raiz com evidência observável (estado da tela no
   momento do clique), não só com a hipótese.
3. Corrigir na camada certa: se for sincronização do teste, esperar
   estado observável da tela logada antes de clicar; se for defeito
   de produto, corrigir o produto.
4. Aplicar a mesma sincronização aos outros testes do arquivo que
   clicam em "Abrir menu" logados sem esperar a tela principal
   (overlay mobile/320px), se a causa se confirmar.
5. Nenhuma assertion removida ou enfraquecida; nenhuma espera por
   tempo fixo nova; nenhum retry novo.

## Critérios de aceitação

- Dado o teste alvo, quando repetido várias vezes seguidas
  (isolado e no arquivo), então passa em todas.
- Dada a suíte de UI completa, quando rodada, então passa sem a
  falha do overlay.
- Dado o PR #114 com a correção publicada na `development`, quando
  os checks rodarem, então frontend conclui sem a falha do
  overlay (cancelamento de run é outra coisa e deve ser nomeado).
- Dado o diff final, então nenhum comportamento de produto muda se
  a causa for só sincronização do teste — ou, se o produto mudar,
  a mudança está descrita e capturada.

## Comportamento preservado

- Menu overlay azul, itens numerados, foco preso, Escape, foco
  devolvido, links vivos, badge afastado, admin/comum, PT-BR/EN,
  claro/escuro/alto contraste, estrela amarela, tutorial
  obrigatório e conta lembrada só após sessão confirmada.
- Nunca enviar candidatura; nunca inventar fatos.

## Fora de escopo

- Merge do PR #114 e promoção para `main`/PRD (decisão do Caio).
- Mudar workflows, settings ou timeouts globais do Playwright.
- Endurecer outros testes além dos que compartilham a mesma causa.

## Restrições e riscos

- **Segurança/privacidade:** repositório público; sem `.env`, dado
  pessoal ou chave em código, teste ou documento.
- **Acessibilidade/localização:** nenhuma mudança de tela é
  esperada; se houver, WCAG 2.2 AA continua valendo.
- **Operacional:** publicação só na `development`, head do PR #114,
  pelo snapshot do conector; produção inalterada.

## Evidência exigida

- Repetições do teste alvo antes e depois, com contagem.
- `format:check`, `lint`, `build`, arquivo completo e suíte UI.
- Quatro lentes: analista, PO, UI/UX e revisão de segurança local.
- Checks do PR #114 por nome e conclusão após publicar.

## Decisões em aberto

- Nenhuma de produto. Se a causa for defeito de produto, a
  correção mínima entra nesta spec e é registrada no plano.
